import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FC,
  type ReactElement,
  type ReactNode,
} from "react";

import "./menu.scss";
import { List, type ListImperativeAPI, type RowComponentProps } from "react-window";
import { useNuiEvent } from "@src/utils/useNuiEvent";
import { MenuThemeProps } from "@src/types/theme";

import { DEFAULT_THEME } from "@src/types/theme";
import applyFont from "@src/utils/applyFont";
import isUrl from "@src/utils/isUrl";
import { MenuDataProps } from "@src/types/menu/Data";
import { ItemProps } from "@src/types/menu/Item";
import Button from "./items/button/button";
import Accordion from "./items/accordion/accordion";
import Checkbox from "./items/checkbox/checkbox";
import ColorList from "./items/colorlist/colorlist";
import ColorPicker from "./items/colorpicker/colorpicker";
import Line from "./items/line/line";
import LinkButton from "./items/linkbutton/linkbutton";
import ListItem from "./items/list/list";
import Counter from "./items/counter/counter";
import SearchBar from "./items/searchbar/searchbar";
import Separator from "./items/separator/separator";
import Slider from "./items/slider/slider";
import Keybind from "./items/keybind/keybind";
import { useKeybindCapture } from "./items/keybind/useKeybindCapture";
import TextArea from "./items/textarea/textarea";
import { fetchNui } from "@src/utils/fetchNui";
import { sendMessage } from "@src/utils/sendMessage";
import { AnimatePresence, motion } from "framer-motion";
import formatString from "@src/utils/formatString";
import { t, useLocale } from "@src/utils/i18n";
import openExternalUrl from "@src/utils/openExternalUrl";
import getHoverStyle from "@src/utils/getHoverStyle";
import {
  getItemsInAnimation,
  getMenuInAnimation,
  getMenuOutAnimation,
  getTextInAnimation,
  itemsStaggerDelay,
  itemsTransition,
  menuAnimationTarget,
  menuTransition,
  textTransition,
} from "@src/animations/menu";

export interface MenuProps {
  app_theme: MenuThemeProps;
  editMode?: boolean;
}

interface AnimatedTextProps {
  animation: MenuThemeProps["animations"]["onText"];
  children: ReactNode;
  valueKey: string | number;
}

const AnimatedText: FC<AnimatedTextProps> = ({ animation, children, valueKey }) => (
  <AnimatePresence mode="popLayout">
    <motion.span
      key={valueKey}
      className="menu_animated_text"
      initial={animation === "none" ? false : getTextInAnimation(animation)}
      animate={menuAnimationTarget}
      exit={animation === "none" ? undefined : { opacity: 0 }}
      transition={animation === "none" ? { duration: 0 } : textTransition}
    >
      {children}
    </motion.span>
  </AnimatePresence>
);

const resolveMenuTheme = (
  theme?: Partial<MenuThemeProps>,
  appTheme = DEFAULT_THEME.menu
): MenuThemeProps => ({
  ...DEFAULT_THEME.menu,
  ...appTheme,
  ...theme,
  default_position: {
    ...DEFAULT_THEME.menu.default_position,
    ...appTheme.default_position,
    ...theme?.default_position,
  },
  colors: {
    ...DEFAULT_THEME.menu.colors,
    ...appTheme.colors,
    ...theme?.colors,
  },
  animations: {
    ...DEFAULT_THEME.menu.animations,
    ...appTheme.animations,
    ...theme?.animations,
  },
});

const clampNumber = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const findSelectableItemIndex = (items: ItemProps[], currentIndex: number, direction: 1 | -1) => {
  if (!items.some((item) => item.uid)) return 0;

  for (let offset = 1; offset <= items.length; offset += 1) {
    const candidateIndex =
      ((currentIndex - 1 + direction * offset + items.length) % items.length) + 1;
    if (items[candidateIndex - 1]?.uid) return candidateIndex;
  }

  return currentIndex;
};

const getScrollTargetIndex = (items: ItemProps[], selectedItemIndex: number) => {
  const selectedIndex = clampNumber(selectedItemIndex - 1, 0, items.length - 1);
  const firstSelectableIndex = items.findIndex((item) => item.uid);

  let lastSelectableIndex = -1;
  for (let index = items.length - 1; index >= 0; index -= 1) {
    if (items[index]?.uid) {
      lastSelectableIndex = index;
      break;
    }
  }

  if (selectedIndex === firstSelectableIndex) return 0;
  if (selectedIndex === lastSelectableIndex) return items.length - 1;

  return selectedIndex;
};

const tabTransitionVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? "100%" : "-100%",
  }),
  center: {
    x: 0,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? "-100%" : "100%",
  }),
};

interface MenuRowProps {
  items: ItemProps[];
  theme: MenuThemeProps;
  rowGap: number;
  rowHeight: number;
  selectedItemIndex: number;
  focusedSearchBarUid?: string;
  focusedTextAreaUid?: string;
  openedColorPickerUid?: string;
  capturingKeybindUid?: string;
  onSearchBarCancel: () => void;
  onSearchBarSubmit: (uid: string, value: string) => void;
  onTextAreaCancel: () => void;
  onTextAreaSubmit: (uid: string, value: string) => void;
  onColorPickerCancel: () => void;
  onColorPickerSubmit: (uid: string, value: string) => void;
  itemAnimation: ReturnType<typeof getItemsInAnimation> | false;
  mouseEnabled: boolean;
  onRowHover: (index: number) => void;
  onRowClick: (index: number, event: React.MouseEvent<HTMLElement>) => void;
  onRowBack: (event: React.MouseEvent<HTMLElement>) => void;
}

interface MenuHistoryEntry {
  currentTab: number;
  selectedItemByTab: Record<number, number>;
}

const MenuRow = ({
  index,
  theme,
  style,
  ariaAttributes,
  items,
  rowGap,
  rowHeight,
  selectedItemIndex,
  focusedSearchBarUid,
  focusedTextAreaUid,
  openedColorPickerUid,
  capturingKeybindUid,
  onSearchBarCancel,
  onSearchBarSubmit,
  onTextAreaCancel,
  onTextAreaSubmit,
  onColorPickerCancel,
  onColorPickerSubmit,
  itemAnimation,
  mouseEnabled,
  onRowHover,
  onRowClick,
  onRowBack,
}: RowComponentProps<MenuRowProps>): ReactElement | null => {
  const item = items[index];
  if (!item) return null;

  let content: ReactElement | null = null;
  switch (item.type) {
    case "accordion":
      content = <Accordion {...item} theme={theme} />;
      break;
    case "button":
      content = <Button {...item} theme={theme} />;
      break;
    case "checkbox":
      content = <Checkbox {...item} theme={theme} />;
      break;
    case "colorlist":
      content = <ColorList {...item} theme={theme} />;
      break;
    case "separator":
      content = <Separator {...item} theme={theme} />;
      break;
    case "line":
      content = <Line {...item} theme={theme} />;
      break;
    case "linkbutton":
      content = <LinkButton {...item} theme={theme} />;
      break;
    case "searchbar":
      content = (
        <SearchBar
          {...item}
          theme={theme}
          isSelected={selectedItemIndex === index + 1}
          isFocused={focusedSearchBarUid === item.uid}
          onCancel={onSearchBarCancel}
          onSubmit={(value) => item.uid && onSearchBarSubmit(item.uid, value)}
        />
      );
      break;
    case "colorpicker":
      content = (
        <ColorPicker
          {...item}
          theme={theme}
          isOpen={openedColorPickerUid === item.uid}
          onCancel={onColorPickerCancel}
          onSubmit={(value) => item.uid && onColorPickerSubmit(item.uid, value)}
        />
      );
      break;
    case "textarea":
      content = (
        <TextArea
          {...item}
          theme={theme}
          isFocused={focusedTextAreaUid === item.uid}
          onCancel={onTextAreaCancel}
          onSubmit={(value) => item.uid && onTextAreaSubmit(item.uid, value)}
        />
      );
      break;
    case "keybind":
      content = <Keybind {...item} theme={theme} isCapturing={capturingKeybindUid === item.uid} />;
      break;
    case "slider":
      content = <Slider {...item} theme={theme} />;
      break;
    case "list":
      content = <ListItem {...item} theme={theme} />;
      break;
    case "counter":
      content = <Counter {...item} theme={theme} />;
      break;
    default:
      return null;
  }

  return (
    <motion.div
      className="menu_item_row"
      initial={itemAnimation}
      animate={menuAnimationTarget}
      transition={{
        ...itemsTransition,
        delay: itemAnimation ? Math.min(index, 12) * itemsStaggerDelay : 0,
      }}
      style={{
        ...style,
        top: index * rowHeight,
        transform: "none",
        paddingBottom: rowGap,
        paddingLeft: `${(item.accordionDepth ?? 0) * 4}%`,
        boxSizing: "border-box",
        cursor: mouseEnabled && item.uid ? "pointer" : undefined,
      }}
      {...ariaAttributes}
      onMouseEnter={mouseEnabled ? () => onRowHover(index + 1) : undefined}
      onClick={mouseEnabled ? (event) => onRowClick(index + 1, event) : undefined}
      onContextMenu={mouseEnabled ? onRowBack : undefined}
    >
      <motion.div
        key={item.uid ?? `${item.type}-${index}`}
        className="menu_item_content"
        initial={
          item.accordionOffsetRows
            ? { opacity: 1, y: item.accordionOffsetRows * rowHeight }
            : item.accordionDepth
              ? { opacity: 0, x: -10, scale: 0.98 }
              : false
        }
        animate={item.accordionClosing ? { opacity: 0, x: -10, scale: 0.98 } : menuAnimationTarget}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      >
        {content}
      </motion.div>
    </motion.div>
  );
};

const FALLBACK_MENU_WIDTH = 360;
const MENU_BANNER_HEIGHT_RATIO = 0.25;
const MENU_INFO_HEIGHT_RATIO = 0.09;
const MENU_ITEM_HEIGHT_RATIO = 0.103;
const MENU_TABS_HEIGHT_RATIO = 0.005;
const MENU_GAP_RATIO = 0.012;
const MENU_ROW_GAP_RATIO = 0.006;
const MENU_PADDING_RATIO = 0.025;

const PREVIEW_MENU: MenuDataProps = {
  uid: "zui-edit-preview",
  title: "Menu d’exemple",
  subtitle: "Aperçu du menu",
  description: "Personnalisation de l’interface",
  tabs: 3,
  current_tab: 1,
  breadcrumb: ["Menu principal", "Menu d’exemple"],
};

const PREVIEW_ITEMS: ItemProps[] = [
  {
    uid: "preview-button",
    type: "button",
    title: "Une option du menu",
    description: "Exemple de description pour calibrer l’affichage.",
  },
  { uid: "preview-checkbox", type: "checkbox", title: "Option activée", state: true },
  { uid: "preview-list", type: "list", title: "Choix", items: ["Standard", "Avancé"], index: 1 },
  {
    uid: "preview-slider",
    type: "slider",
    title: "Volume",
    percentage: 65,
    properties: { IsDisabled: false, ShowPercentage: true },
  },
  {
    uid: "preview-disabled",
    type: "button",
    title: "Option indisponible",
    properties: { IsDisabled: true },
  },
];

const Menu: FC<MenuProps> = ({ app_theme, editMode = false }) => {
  useLocale();
  const [visible, setVisible] = useState<boolean>(false);
  const [theme, setTheme] = useState<Partial<MenuThemeProps>>();
  const [data, setData] = useState<MenuDataProps>();
  const [items, setItems] = useState<ItemProps[]>([]);
  const [menuWidth, setMenuWidth] = useState<number>(FALLBACK_MENU_WIDTH);
  const resolvedTheme = useMemo(() => resolveMenuTheme(theme, app_theme), [theme, app_theme]);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const bannerRef = useRef<HTMLDivElement | null>(null);
  const informationsRef = useRef<HTMLDivElement | null>(null);
  const currentTabRef = useRef<number>(1);
  const currentMenuUidRef = useRef<string | undefined>(undefined);
  const menuHistoryRef = useRef<Map<string, MenuHistoryEntry>>(new Map());
  const itemsAnimationTimeoutRef = useRef<number | undefined>(undefined);
  const [selectedItemIndex, setSelectedItemIndex] = useState<number>(1);
  const [tabDirection, setTabDirection] = useState<number>(1);
  const [itemsTransitionMode, setItemsTransitionMode] = useState<"menu" | "tab">("menu");
  const [itemsAnimationEnabled, setItemsAnimationEnabled] = useState<boolean>(false);
  const [focusedSearchBarUid, setFocusedSearchBarUid] = useState<string>();
  const [focusedTextAreaUid, setFocusedTextAreaUid] = useState<string>();
  const [openedColorPickerUid, setOpenedColorPickerUid] = useState<string>();

  const updateKeybindValue = useCallback((uid: string, value: string) => {
    setItems((currentItems) => currentItems.map((item) => item.uid === uid ? { ...item, value } : item));
  }, []);
  const keybindCapture = useKeybindCapture(items, data?.uid, data?.current_tab, visible && !editMode, updateKeybindValue);

  const displayData = editMode ? PREVIEW_MENU : data;
  const displayItems = editMode ? PREVIEW_ITEMS : items;
  const displaySelectedItemIndex = editMode ? 1 : selectedItemIndex;
  const shouldDisplay = visible || editMode;

  const listRef = useRef<ListImperativeAPI | null>(null);
  const setActiveListRef = useCallback(
    (instance: ListImperativeAPI | null) => {
      if (instance) {
        listRef.current = instance;
      }
    },
    [listRef]
  );
  const cancelSearchBar = useCallback(() => {
    setFocusedSearchBarUid(undefined);
    fetchNui("zUIv3:webapp:set_focus", { state: false });
  }, []);
  const submitSearchBar = useCallback((uid: string, value: string) => {
    setItems((currentItems) =>
      currentItems.map((item) => (item.uid === uid ? { ...item, value } : item))
    );
    setFocusedSearchBarUid(undefined);
    fetchNui("zUIv3:webapp:set_focus", { state: false });
    fetchNui("zUIv3:webapp:menu:searchbar_submit", { uid, value });
  }, []);
  const cancelTextArea = useCallback(() => {
    setFocusedTextAreaUid(undefined);
    fetchNui("zUIv3:webapp:set_focus", { state: false });
  }, []);
  const submitTextArea = useCallback((uid: string, value: string) => {
    setItems((currentItems) =>
      currentItems.map((item) => (item.uid === uid ? { ...item, value } : item))
    );
    setFocusedTextAreaUid(undefined);
    fetchNui("zUIv3:webapp:set_focus", { state: false });
    fetchNui("zUIv3:webapp:menu:textarea_submit", { uid, value });
  }, []);
  const cancelColorPicker = useCallback(() => {
    setOpenedColorPickerUid(undefined);
    fetchNui("zUIv3:webapp:set_focus", { state: false });
  }, []);
  const submitColorPicker = useCallback((uid: string, value: string) => {
    setItems((currentItems) =>
      currentItems.map((item) => (item.uid === uid ? { ...item, value } : item))
    );
    setOpenedColorPickerUid(undefined);
    fetchNui("zUIv3:webapp:set_focus", { state: false });
    fetchNui("zUIv3:webapp:menu:colorpicker_submit", { uid, value });
  }, []);

  useEffect(() => {
    const unavailable = (uid?: string) => uid && !items.some((item) => item.uid === uid && !item.properties?.Loading && !item.properties?.IsDisabled);
    if (unavailable(focusedSearchBarUid)) cancelSearchBar();
    if (unavailable(focusedTextAreaUid)) cancelTextArea();
    if (unavailable(openedColorPickerUid)) cancelColorPicker();
  }, [items, focusedSearchBarUid, focusedTextAreaUid, openedColorPickerUid, cancelSearchBar, cancelTextArea, cancelColorPicker]);

  useEffect(
    () => () => {
      if (itemsAnimationTimeoutRef.current !== undefined) {
        window.clearTimeout(itemsAnimationTimeoutRef.current);
      }
    },
    []
  );

  useEffect(() => {
    if (!shouldDisplay || !displayItems.length) return;

    const scrollTargetIndex = getScrollTargetIndex(displayItems, displaySelectedItemIndex);
    const scrollToSelectedItem = () => {
      listRef.current?.scrollToRow({
        index: scrollTargetIndex,
        align: "auto",
        behavior: resolvedTheme.animations.onScroll ? "smooth" : "auto",
      });
    };

    const animationFrame = window.requestAnimationFrame(scrollToSelectedItem);
    const transitionRetry = window.setTimeout(scrollToSelectedItem, 350);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.clearTimeout(transitionRetry);
    };
  }, [
    shouldDisplay,
    displayData?.uid,
    displayData?.current_tab,
    displaySelectedItemIndex,
    displayItems,
    resolvedTheme.animations.onScroll,
  ]);

  useEffect(() => {
    if (!shouldDisplay || !menuRef.current) return;

    const menuElement = menuRef.current;

    const updateMenuWidth = () => {
      const width = menuElement.offsetWidth;
      if (!width) return;

      setMenuWidth((previousWidth) =>
        Math.abs(previousWidth - width) < 0.5 ? previousWidth : width
      );
    };

    updateMenuWidth();

    window.addEventListener("resize", updateMenuWidth);

    return () => {
      window.removeEventListener("resize", updateMenuWidth);
    };
  }, [shouldDisplay]);

  useEffect(() => {
    if (!shouldDisplay || !menuRef.current) return;

    const menuElement = menuRef.current;

    const setFontSizeFromHeight = (
      variableName: string,
      element: HTMLDivElement | null,
      ratio: number,
      min: number,
      max: number
    ) => {
      if (!element) return;
      const height = element.offsetHeight;
      if (!height) return;

      const fontSize = clampNumber(height * ratio, min, max);
      const nextValue = `${fontSize}px`;
      if (menuElement.style.getPropertyValue(variableName) !== nextValue) {
        menuElement.style.setProperty(variableName, nextValue);
      }
    };

    const updateFontSizes = () => {
      setFontSizeFromHeight("--menu-banner-title-size", bannerRef.current, 0.25, 12, 42);
      setFontSizeFromHeight("--menu-banner-subtitle-size", bannerRef.current, 0.16, 10, 30);
      setFontSizeFromHeight("--menu-info-size", informationsRef.current, 0.35, 10, 24);
    };

    updateFontSizes();
    window.addEventListener("resize", updateFontSizes);

    return () => {
      window.removeEventListener("resize", updateFontSizes);
    };
  }, [
    shouldDisplay,
    resolvedTheme.display_banner,
    resolvedTheme.display_informations,
    displayData?.description,
    displayData?.tabs,
  ]);

  useEffect(() => {
    if (resolvedTheme.font) applyFont(resolvedTheme, "menu");
  }, [resolvedTheme]);

  useNuiEvent<Partial<MenuThemeProps>>("zUIv3:webapp:menu:apply_theme", setTheme);

  const releaseInputs = () => {
    if (!focusedSearchBarUid && !focusedTextAreaUid && !openedColorPickerUid) return;
    setFocusedSearchBarUid(undefined);
    setFocusedTextAreaUid(undefined);
    setOpenedColorPickerUid(undefined);
    fetchNui("zUIv3:webapp:set_focus", { state: false });
  };

  useNuiEvent<MenuDataProps>("zUIv3:webapp:menu:open", (data) => {
    const isMenuChange = currentMenuUidRef.current !== data.uid;
    const currentTab = data.current_tab ?? 1;
    const history = data.uid ? menuHistoryRef.current.get(data.uid) : undefined;

    currentMenuUidRef.current = data.uid;
    currentTabRef.current = currentTab;

    if (isMenuChange) {
      releaseInputs();
      if (itemsAnimationTimeoutRef.current !== undefined) {
        window.clearTimeout(itemsAnimationTimeoutRef.current);
      }

      setItemsAnimationEnabled(true);
      itemsAnimationTimeoutRef.current = window.setTimeout(() => {
        setItemsAnimationEnabled(false);
        itemsAnimationTimeoutRef.current = undefined;
      }, 1000);

      setSelectedItemIndex(history?.selectedItemByTab[currentTab] ?? 1);
      setItemsTransitionMode("menu");
      setItems([]);
    }

    setData(data);
    setVisible(true);
  });

  useNuiEvent<MenuDataProps>("zUIv3:webapp:menu:update_metadata", (metadata) => {
    if (metadata.uid && currentMenuUidRef.current !== metadata.uid) return;

    setData((previousData) => (previousData ? { ...previousData, ...metadata } : previousData));
  });

  useNuiEvent("zUIv3:webapp:menu:hide", () => {
    releaseInputs();
    if (itemsAnimationTimeoutRef.current !== undefined) {
      window.clearTimeout(itemsAnimationTimeoutRef.current);
      itemsAnimationTimeoutRef.current = undefined;
    }

    setItemsAnimationEnabled(false);
    setVisible(false);
    currentMenuUidRef.current = undefined;
  });

  useNuiEvent<{ items: ItemProps[]; menu_uid?: string; current_tab?: number }>(
    "zUIv3:webapp:menu:update_items",
    ({ items: nextItems, menu_uid, current_tab }) => {
      if (menu_uid && currentMenuUidRef.current && menu_uid !== currentMenuUidRef.current) {
        return;
      }

      setItems((previousItems) => {
        const previousPositions = new Map<string, number>();
        previousItems.forEach((item, itemIndex) => {
          if (item.uid) previousPositions.set(item.uid, itemIndex);
        });

        return nextItems.map((item, itemIndex) => {
          const previousIndex = item.uid ? previousPositions.get(item.uid) : undefined;
          const accordionOffsetRows =
            previousIndex !== undefined && previousIndex !== itemIndex
              ? previousIndex - itemIndex
              : undefined;

          return { ...item, accordionOffsetRows };
        });
      });
      if (current_tab !== undefined) {
        const previousTab = currentTabRef.current;
        if (current_tab !== previousTab) {
          setItemsTransitionMode("tab");
          setTabDirection(current_tab > previousTab ? 1 : -1);
          currentTabRef.current = current_tab;
        }

        setData((previousData) => (previousData ? { ...previousData, current_tab } : previousData));
      }
    }
  );

  useEffect(() => {
    const menuUid = data?.uid;
    if (!menuUid) return;

    const currentTab = data.current_tab ?? 1;
    const history = menuHistoryRef.current.get(menuUid);
    setSelectedItemIndex(history?.selectedItemByTab[currentTab] ?? 1);
  }, [data?.uid, data?.current_tab]);

  useEffect(() => {
    const menuUid = currentMenuUidRef.current;
    if (!menuUid || selectedItemIndex < 1 || !items.length) return;

    const currentTab = currentTabRef.current;
    const history = menuHistoryRef.current.get(menuUid) ?? {
      currentTab,
      selectedItemByTab: {},
    };

    history.currentTab = currentTab;
    history.selectedItemByTab[currentTab] = selectedItemIndex;
    menuHistoryRef.current.set(menuUid, history);
  }, [selectedItemIndex, items.length]);

  useEffect(() => {
    if (!items.length) return;
    setSelectedItemIndex((currentIndex) => {
      const safeIndex = clampNumber(currentIndex, 1, items.length);
      if (items[safeIndex - 1]?.uid) return safeIndex;

      return findSelectableItemIndex(items, safeIndex, 1);
    });
  }, [items]);

  const selectedItemUid = items[selectedItemIndex - 1]?.uid;
  useEffect(() => {
    if (editMode || !visible || !data?.uid) return;
    fetchNui("zUIv3:webapp:menu:item_hovered", {
      menu_uid: data.uid,
      current_tab: data.current_tab ?? 1,
      uid: selectedItemUid ?? null,
    });
  }, [editMode, visible, data?.uid, data?.current_tab, selectedItemUid]);

  const isBlocked = () =>
    editMode || keybindCapture.active.current || !!focusedSearchBarUid || !!focusedTextAreaUid || !!openedColorPickerUid;

  const adjustItem = (index: number, direction: 1 | -1, held = 0) => {
    const selectedItem = items[index - 1];
    if (!selectedItem?.uid || selectedItem.properties?.IsDisabled || selectedItem.properties?.Loading) return;

    if (selectedItem.type === "slider") {
      const step = Math.max(0.01, Math.abs(selectedItem.step ?? 1));
      const percentage = clampNumber((selectedItem.percentage ?? 0) + direction * step, 0, 100);
      if (percentage === selectedItem.percentage) return;

      sendMessage("sounds:play", { sound: "switch" });
      setItems((currentItems) =>
        currentItems.map((item) => (item.uid === selectedItem.uid ? { ...item, percentage } : item))
      );
      fetchNui("zUIv3:webapp:menu:slider_change", { uid: selectedItem.uid, percentage });
    } else if (selectedItem.type === "counter") {
      const multiplier = held >= 2500 ? 10 : held >= 1200 ? 5 : 1;
      const step = Math.abs(selectedItem.step ?? 1) * multiplier;
      const min = selectedItem.min ?? Number.NEGATIVE_INFINITY;
      const max = selectedItem.max ?? Number.POSITIVE_INFINITY;
      const raw = (selectedItem.count ?? 0) + direction * step;
      const count = clampNumber(Math.round(raw * 10000) / 10000, min, max);
      if (count === selectedItem.count) return;

      sendMessage("sounds:play", { sound: "switch" });
      setItems((currentItems) =>
        currentItems.map((item) =>
          item.uid === selectedItem.uid ? { ...item, count, listDirection: direction } : item
        )
      );
      fetchNui("zUIv3:webapp:menu:counter_change", { uid: selectedItem.uid, count });
    } else if (selectedItem.type === "list" && selectedItem.items?.length) {
      const total = selectedItem.items.length;
      const currentIndex = clampNumber(selectedItem.index ?? 1, 1, total);
      const nextIndex = ((currentIndex - 1 + direction + total) % total) + 1;

      sendMessage("sounds:play", { sound: "switch" });
      setItems((currentItems) =>
        currentItems.map((item) =>
          item.uid === selectedItem.uid ? { ...item, index: nextIndex, listDirection: direction } : item
        )
      );
      fetchNui("zUIv3:webapp:menu:list_change", { uid: selectedItem.uid, index: nextIndex });
    } else if (selectedItem.type === "colorlist" && selectedItem.colors?.length) {
      const total = selectedItem.colors.length;
      const currentIndex = clampNumber(selectedItem.index ?? 1, 1, total);
      const nextIndex = ((currentIndex - 1 + direction + total) % total) + 1;

      sendMessage("sounds:play", { sound: "switch" });
      setItems((currentItems) =>
        currentItems.map((item) =>
          item.uid === selectedItem.uid ? { ...item, index: nextIndex, listDirection: direction } : item
        )
      );
      fetchNui("zUIv3:webapp:menu:colorlist_change", { uid: selectedItem.uid, index: nextIndex });
    }
  };

  const activateItem = (index: number) => {
    const selectedItem = items[index - 1];
    if (!selectedItem) return;
    sendMessage("sounds:play", { sound: "enter" });
    if (!selectedItem.uid || selectedItem.properties?.IsDisabled || selectedItem.properties?.Loading) return;

    if (selectedItem.type === "keybind") {
      void keybindCapture.start(selectedItem.uid);
      return;
    }
    if (selectedItem.type === "searchbar") {
      setFocusedTextAreaUid(undefined);
      setOpenedColorPickerUid(undefined);
      setFocusedSearchBarUid(selectedItem.uid);
      fetchNui("zUIv3:webapp:set_focus", { state: true });
      return;
    }
    if (selectedItem.type === "textarea") {
      setFocusedSearchBarUid(undefined);
      setOpenedColorPickerUid(undefined);
      setFocusedTextAreaUid(selectedItem.uid);
      fetchNui("zUIv3:webapp:set_focus", { state: true });
      return;
    }
    if (selectedItem.type === "colorpicker") {
      setFocusedSearchBarUid(undefined);
      setFocusedTextAreaUid(undefined);
      setOpenedColorPickerUid(selectedItem.uid);
      fetchNui("zUIv3:webapp:set_focus", { state: true });
      return;
    }
    if (selectedItem.type === "checkbox" && !selectedItem.properties?.Confirm) {
      setItems((currentItems) =>
        currentItems.map((item) => (item.uid === selectedItem.uid ? { ...item, state: !item.state } : item))
      );
    }
    if (selectedItem.type === "linkbutton" && selectedItem.link) {
      openExternalUrl(selectedItem.link);
    }
    if (selectedItem.type === "accordion" && selectedItem.expanded) {
      const parentDepth = selectedItem.accordionDepth ?? 0;
      setItems((currentItems) => {
        let lastChildIndex = index - 1;
        while (
          lastChildIndex + 1 < currentItems.length &&
          (currentItems[lastChildIndex + 1].accordionDepth ?? 0) > parentDepth
        ) {
          lastChildIndex += 1;
        }

        return currentItems.map((item, itemIndex) => {
          if (itemIndex === index - 1) return { ...item, expanded: false };
          return itemIndex >= index && itemIndex <= lastChildIndex
            ? { ...item, accordionClosing: true }
            : item;
        });
      });
      window.setTimeout(() => {
        fetchNui("zUIv3:webapp:menu:item_selected", selectedItem);
      }, 180);
      return;
    }
    fetchNui("zUIv3:webapp:menu:item_selected", selectedItem);
  };

  const goBack = () => {
    sendMessage("sounds:play", { sound: "backspace" });
    fetchNui("zUIv3:webapp:menu:return");
  };

  const moveSelection = (direction: 1 | -1) => {
    sendMessage("sounds:play", { sound: "switch" });
    setSelectedItemIndex((currentIndex) => findSelectableItemIndex(items, currentIndex, direction));
  };

  useNuiEvent<{ key: string; held?: number }>("zUIv3:webapp:menu:interact", ({ key, held }) => {
    if (isBlocked()) return;

    switch (key) {
      case "UP":
        moveSelection(-1);
        break;
      case "DOWN":
        moveSelection(1);
        break;
      case "LEFT":
      case "RIGHT":
        adjustItem(selectedItemIndex, key === "RIGHT" ? 1 : -1, held);
        break;
      case "RETURN":
        activateItem(selectedItemIndex);
        break;
      case "BACK":
        goBack();
        break;
      case "TAB":
        if (data?.tabs && data.tabs > 1) {
          const currentTab = data.current_tab ?? 1;
          const nextTab = currentTab < data.tabs ? currentTab + 1 : 1;

          setItemsTransitionMode("tab");
          setTabDirection(nextTab > currentTab ? 1 : -1);
          window.requestAnimationFrame(() => {
            fetchNui("zUIv3:webapp:menu:switch");
          });
        }
        break;
    }
  });

  useNuiEvent<{ uid: string }>("zUIv3:webapp:menu:shortcut", ({ uid }) => {
    if (isBlocked()) return;
    const index = items.findIndex((item) => item.uid === uid) + 1;
    if (index > 0) activateItem(index);
  });

  const mouseEnabled = !editMode && visible && data?.mouse === true;
  const handleRowHover = (index: number) => {
    if (!mouseEnabled || isBlocked() || index === selectedItemIndex || !items[index - 1]?.uid) return;
    setSelectedItemIndex(index);
  };
  const handleRowClick = (index: number, event: React.MouseEvent<HTMLElement>) => {
    if (!mouseEnabled || isBlocked()) return;
    const item = items[index - 1];
    if (!item?.uid) return;
    setSelectedItemIndex(index);
    if (["slider", "counter", "list", "colorlist"].includes(item.type)) {
      const bounds = event.currentTarget.getBoundingClientRect();
      adjustItem(index, event.clientX >= bounds.left + bounds.width / 2 ? 1 : -1);
      return;
    }
    activateItem(index);
  };
  const handleRowBack = (event: React.MouseEvent<HTMLElement>) => {
    event.preventDefault();
    if (!mouseEnabled || isBlocked()) return;
    goBack();
  };
  const handleWheel = (event: React.WheelEvent<HTMLElement>) => {
    if (!mouseEnabled || isBlocked() || event.deltaY === 0) return;
    moveSelection(event.deltaY > 0 ? 1 : -1);
  };

  const fetchBannerStyle = (): React.CSSProperties | undefined => {
    let style = {};
    if ((!displayData?.banner || !isUrl(displayData.banner)) && resolvedTheme.colors.primary) {
      style = {
        backgroundColor: resolvedTheme.colors.primary,
        ...style,
      };
    }
    if (resolvedTheme.padding) {
      style = {
        borderRadius: `${resolvedTheme.corner_radius}em`,
        ...style,
      };
    }
    return style;
  };

  const measuredMenuWidth = Math.max(1, menuWidth || FALLBACK_MENU_WIDTH);
  const menuGap = resolvedTheme.gap ? measuredMenuWidth * MENU_GAP_RATIO : 0;
  const menuPadding = resolvedTheme.padding ? measuredMenuWidth * MENU_PADDING_RATIO : 0;
  const bannerHeight = measuredMenuWidth * MENU_BANNER_HEIGHT_RATIO;
  const informationHeight = measuredMenuWidth * MENU_INFO_HEIGHT_RATIO;
  const rowGap = resolvedTheme.gap ? measuredMenuWidth * MENU_ROW_GAP_RATIO : 0;
  const tabHeight = measuredMenuWidth * MENU_TABS_HEIGHT_RATIO;
  const maxVisibleItems = Math.max(1, resolvedTheme.max_visible_items);
  const visibleRows = Math.max(1, Math.min(displayItems.length, maxVisibleItems));
  const virtualizedRowHeight = Math.max(1, measuredMenuWidth * MENU_ITEM_HEIGHT_RATIO);
  const virtualizedListHeight = Math.max(1, visibleRows * virtualizedRowHeight);
  const tabCount = displayData?.tabs ?? 0;
  const menuContentWidth = Math.max(0, measuredMenuWidth - menuPadding * 2);
  const tabSegmentWidth =
    tabCount > 0 ? Math.max(0, (menuContentWidth - menuGap * (tabCount - 1)) / tabCount) : 0;
  const activeTabOffset = ((displayData?.current_tab ?? 1) - 1) * (tabSegmentWidth + menuGap);
  const selectedItemDescription = displayItems[displaySelectedItemIndex - 1]?.description;
  const selectedItemDepth = displayItems[displaySelectedItemIndex - 1]?.accordionDepth ?? 0;
  const menuOpenAnimation = getMenuInAnimation(resolvedTheme.animations.onOpen);
  const menuCloseAnimation = getMenuOutAnimation(resolvedTheme.animations.onClose);
  const itemsOpenAnimation = getItemsInAnimation(resolvedTheme.animations.onItems);
  const isTabTransition = !editMode && itemsTransitionMode === "tab";
  const breadcrumb = displayData?.breadcrumb ?? [];
  const showBreadcrumb = resolvedTheme.display_breadcrumb === true && breadcrumb.length > 1;

  return (
    <AnimatePresence>
      {shouldDisplay && (
        <motion.div
          id="menu"
          key="menu"
          ref={menuRef}
          initial={resolvedTheme.animations.onOpen === "none" ? false : menuOpenAnimation}
          animate={menuAnimationTarget}
          exit={resolvedTheme.animations.onClose === "none" ? undefined : menuCloseAnimation}
          transition={
            resolvedTheme.animations.onOpen === "none" &&
              resolvedTheme.animations.onClose === "none"
              ? { duration: 0 }
              : menuTransition
          }
          style={{
            backgroundColor: resolvedTheme.colors.background,
            borderRadius: `${resolvedTheme.corner_radius}em`,
            padding: menuPadding,
            gap: menuGap,
          }}
        >
          {resolvedTheme.display_banner && (
            <div
              id="menu_banner"
              ref={bannerRef}
              style={{ ...fetchBannerStyle(), height: bannerHeight }}
            >
              {displayData?.banner && isUrl(displayData.banner) && (
                <img id="menu_banner_image" src={displayData.banner} alt="banner" />
              )}
              {(displayData?.title || displayData?.subtitle) && (
                <div id="menu_banner_overlay">
                  {displayData?.title && (
                    <h1
                      id="menu_banner_overlay_title"
                      style={{
                        fontFamily: "var(--custom-menu-font, sans-serif)",
                        color: resolvedTheme.colors.title,
                      }}
                    >
                      <AnimatedText
                        animation={resolvedTheme.animations.onText}
                        valueKey={displayData.title}
                      >
                        {formatString(displayData.title)}
                      </AnimatedText>
                    </h1>
                  )}
                  {displayData?.subtitle && (
                    <h1
                      id="menu_banner_overlay_subtitle"
                      style={{
                        color: resolvedTheme.colors.subtitle,
                        fontFamily: "var(--custom-menu-font, sans-serif)",
                      }}
                    >
                      <AnimatedText
                        animation={resolvedTheme.animations.onText}
                        valueKey={displayData.subtitle}
                      >
                        {formatString(displayData.subtitle)}
                      </AnimatedText>
                    </h1>
                  )}
                </div>
              )}
            </div>
          )}
          {showBreadcrumb && (
            <nav
              id="menu_breadcrumb"
              aria-label="breadcrumb"
              style={{
                color: resolvedTheme.colors.breadcrumb ?? resolvedTheme.colors.description,
                fontFamily: "var(--custom-menu-font, sans-serif)",
              }}
            >
              {breadcrumb.map((title, index) => (
                <span key={`${index}-${title}`} className="menu_breadcrumb_entry">
                  {index > 0 && (
                    <span className="menu_breadcrumb_separator" aria-hidden="true">
                      {t("menu.breadcrumb_separator")}
                    </span>
                  )}
                  <span
                    className={index === breadcrumb.length - 1 ? "menu_breadcrumb_current" : undefined}
                    style={index === breadcrumb.length - 1 ? { color: resolvedTheme.colors.title } : undefined}
                  >
                    {formatString(title)}
                  </span>
                </span>
              ))}
            </nav>
          )}
          {resolvedTheme.display_informations && displayData?.description && (
            <div
              id="menu_informations"
              ref={informationsRef}
              style={{
                height: informationHeight,
                borderRadius: `${resolvedTheme.padding ? resolvedTheme.corner_radius : 0}em`,
                backgroundColor: resolvedTheme.colors.informations,
              }}
            >
              <h1
                id="menu_description"
                style={{
                  color: resolvedTheme.colors.description,
                  fontFamily: "var(--custom-menu-font, sans-serif)",
                }}
              >
                <AnimatedText
                  animation={resolvedTheme.animations.onText}
                  valueKey={displayData.description}
                >
                  {formatString(displayData.description)}
                </AnimatedText>
              </h1>
              <h1
                id="menu_items_counter"
                style={{
                  color: resolvedTheme.colors.items_counter,
                  fontFamily: "var(--custom-menu-font, sans-serif)",
                }}
              >
                <AnimatedText
                  animation={resolvedTheme.animations.onText}
                  valueKey={`${displaySelectedItemIndex}/${displayItems.length}`}
                >
                  {displaySelectedItemIndex} / {displayItems.length}
                </AnimatedText>
              </h1>
            </div>
          )}
          {displayItems.length > 0 && (
            <div
              id="menu_items"
              style={{
                height: virtualizedListHeight,
              }}
              onWheel={mouseEnabled ? handleWheel : undefined}
              onContextMenu={mouseEnabled ? handleRowBack : undefined}
            >
              <AnimatePresence mode="popLayout" custom={tabDirection}>
                <motion.div
                  key={`menu-items-${displayData?.uid ?? "unknown"}-${displayData?.current_tab ?? 1}`}
                  className="menu_items_panel"
                  custom={tabDirection}
                  variants={isTabTransition ? tabTransitionVariants : undefined}
                  initial={
                    isTabTransition ? (resolvedTheme.animations.onSwitch ? "enter" : false) : false
                  }
                  animate={isTabTransition ? "center" : menuAnimationTarget}
                  exit={isTabTransition && resolvedTheme.animations.onSwitch ? "exit" : undefined}
                  transition={
                    isTabTransition
                      ? {
                        duration: resolvedTheme.animations.onSwitch ? 0.3 : 0,
                        ease: "easeInOut",
                      }
                      : resolvedTheme.animations.onItems === "none"
                        ? { duration: 0 }
                        : itemsTransition
                  }
                  style={{
                    height: virtualizedListHeight,
                  }}
                >
                  <List
                    rowCount={displayItems.length}
                    rowHeight={virtualizedRowHeight}
                    listRef={setActiveListRef}
                    rowComponent={MenuRow}
                    rowProps={{
                      items: displayItems,
                      theme: resolvedTheme,
                      rowGap,
                      rowHeight: virtualizedRowHeight,
                      selectedItemIndex: displaySelectedItemIndex,
                      focusedSearchBarUid: editMode ? undefined : focusedSearchBarUid,
                      focusedTextAreaUid: editMode ? undefined : focusedTextAreaUid,
                      openedColorPickerUid: editMode ? undefined : openedColorPickerUid,
                      capturingKeybindUid: keybindCapture.capturingUid,
                      onSearchBarCancel: cancelSearchBar,
                      onSearchBarSubmit: submitSearchBar,
                      onTextAreaCancel: cancelTextArea,
                      onTextAreaSubmit: submitTextArea,
                      onColorPickerCancel: cancelColorPicker,
                      onColorPickerSubmit: submitColorPicker,
                      itemAnimation:
                        !editMode &&
                          itemsAnimationEnabled &&
                          !isTabTransition &&
                          resolvedTheme.animations.onItems !== "none"
                          ? itemsOpenAnimation
                          : false,
                      mouseEnabled,
                      onRowHover: handleRowHover,
                      onRowClick: handleRowClick,
                      onRowBack: handleRowBack,
                    }}
                    overscanCount={4}
                    style={{
                      position: "relative",
                      width: "100%",
                      height: virtualizedListHeight,
                    }}
                  >
                    {displayItems[displaySelectedItemIndex - 1]?.uid && <motion.span
                      id="hover-bar"
                      initial={false}
                      animate={{
                        top: (displaySelectedItemIndex - 1) * virtualizedRowHeight,
                        left: `${selectedItemDepth * 4}%`,
                        width: `${100 - selectedItemDepth * 4}%`,
                      }}
                      transition={
                        resolvedTheme.animations.onSelect
                          ? { duration: 0.15, ease: "easeInOut" }
                          : { duration: 0 }
                      }
                      style={{
                        ...getHoverStyle(resolvedTheme.hover_style, resolvedTheme.colors.primary),
                        height: virtualizedRowHeight - rowGap,
                        borderRadius: `${resolvedTheme.gap ? resolvedTheme.corner_radius : 0}em`,
                      }}
                    />}
                  </List>
                </motion.div>
              </AnimatePresence>
            </div>
          )}
          {displayData?.tabs && displayData.tabs > 1 && (
            <div id="menu_tabs" style={{ height: tabHeight, gap: menuGap }}>
              {Array.from({ length: displayData.tabs }, (_, i) => (
                <div
                  key={i}
                  className="menu_tab"
                  style={{
                    width: "100%",
                    height: "100%",
                    backgroundColor: resolvedTheme.colors.secondary,
                    borderRadius: tabHeight / 2,
                  }}
                />
              ))}
              <motion.span
                className="menu_tab_active"
                initial={false}
                animate={{ x: activeTabOffset }}
                transition={{
                  duration: resolvedTheme.animations.onSwitch ? 0.25 : 0,
                  ease: "easeInOut",
                }}
                style={{
                  width: tabSegmentWidth,
                  height: tabHeight,
                  backgroundColor: resolvedTheme.colors.primary,
                  borderRadius: tabHeight / 2,
                  boxShadow: `0 0 10px ${resolvedTheme.colors.primary}`,
                }}
              />
            </div>
          )}
          {resolvedTheme.display_controls_indicator && (<div id="menu_indicator" style={{
            height: informationHeight,
            borderRadius: `${resolvedTheme.padding ? resolvedTheme.corner_radius : 0}em`,
            backgroundColor: resolvedTheme.colors.informations,
          }}>
            <svg width="12" height="21" viewBox="0 0 12 21" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M1 14L6 19L11 14M11 7L6 2L1 7" stroke="white" stroke-width="2" stroke-linecap="round" />
            </svg>
          </div>)}
          <AnimatePresence mode="popLayout">
            {resolvedTheme.description_position === "menu" && selectedItemDescription && (
              <motion.div
                id="menu_selected_item_description"
                key={selectedItemDescription}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                style={{
                  color: resolvedTheme.colors.description,
                  background: resolvedTheme.gap ? resolvedTheme.colors.secondary : "none",
                  borderRadius: `${resolvedTheme.padding ? resolvedTheme.corner_radius : 0}em`,
                  fontFamily: "var(--custom-menu-font, sans-serif)",
                }}
              >
                {formatString(selectedItemDescription)}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div >
      )}
    </AnimatePresence >
  );
};

export default Menu;
