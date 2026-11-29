import type { RadialThemeProps } from "./radial";
import type { SkillCheckThemeProps } from "./skillcheck";
import type { InteractionThemeProps } from "./interaction";
import type {
  ItemsInAnimationName,
  MenuInAnimationName,
  MenuOutAnimationName,
  TextInAnimationName,
} from "@src/animations/menu";
import type {
  InfoInAnimationName,
  InfoOutAnimationName,
  InfoUpdateAnimationName,
} from "@src/animations/info";

export interface InfoThemeProps {
  width: number;
  default_position: {
    x: string | number;
    y: string | number;
    anchor?: "top-left" | "top-right" | "bottom-center" | "bottom-right";
  };
  corner_radius: number;
  perspective: boolean;
  shadow: boolean;
  animations: {
    onOpen: InfoInAnimationName;
    onClose: InfoOutAnimationName;
    onUpdate: InfoUpdateAnimationName;
  };
  colors: {
    primary: string;
    background: string;
    text: string;
  };
  font: string;
}

export interface MenuThemeProps {
  width: number;
  default_position: {
    x: string | number;
    y: string | number;
    anchor?: "top-left" | "top-right" | "bottom-center" | "bottom-right";
  };
  display_banner: boolean;
  display_informations: boolean;
  display_controls_indicator: boolean;
  display_breadcrumb?: boolean;
  description_position: "item" | "menu";
  corner_radius: number;
  perspective: boolean;
  gap: boolean;
  padding: boolean;
  shadow: boolean;
  hover_style: string;
  checkbox_style: "default" | "advanced";
  list_scroll_speed: number;
  animations: {
    onOpen: MenuInAnimationName;
    onClose: MenuOutAnimationName;
    onItems: ItemsInAnimationName;
    onText: TextInAnimationName;
    onSwitch: boolean;
    onScroll: boolean;
    onSelect: boolean;
  };
  colors: {
    background: string;
    primary: string;
    secondary: string;
    informations: string;
    controls_indicator: string;
    title: string;
    subtitle: string;
    description: string;
    items: {
      label: string;
      description: string;
    };
    items_counter: string;
    breadcrumb?: string;
  };
  sound: boolean;
  font: string;
  max_visible_items: number;
}

export interface ContextThemeProps {
  width: number;
  display_banner: boolean;
  description_position: "item" | "menu";
  corner_radius: number;
  perspective: boolean;
  padding: boolean;
  gap: boolean;
  shadow: boolean;
  hover_style: string;
  checkbox_style: "default" | "advanced";
  animations: {
    onOpen: MenuInAnimationName;
    onClose: MenuOutAnimationName;
    onItems: ItemsInAnimationName;
    onSelect: boolean;
  };
  colors: {
    background: string;
    primary: string;
    secondary: string;
    description_background: string;
    items: {
      label: string;
      description: string;
    };
  };
  sound: boolean;
  font: string;
  max_visible_items: number;
}

export interface ModalThemeProps {
  width: number;
  max_height: number;
  corner_radius: number;
  field_corner_radius: number;
  button_corner_radius: number;
  padding: number;
  gap: number;
  input_height: number;
  button_height: number;
  border_width: number;
  shadow: boolean;
  animations: {
    onOpen: MenuInAnimationName;
    onClose: MenuOutAnimationName;
    onItems: ItemsInAnimationName;
  };
  colors: {
    overlay: string;
    background: string;
    surface: string;
    surface_hover: string;
    input: string;
    input_hover: string;
    input_focus: string;
    primary: string;
    primary_text: string;
    text: string;
    muted: string;
    placeholder: string;
    border: string;
    error: string;
    success: string;
    cancel: string;
    cancel_text: string;
  };
  typography: {
    title_size: number;
    description_size: number;
    label_size: number;
    input_size: number;
    hint_size: number;
    button_size: number;
  };
  font: string;
}

export interface HelpThemeProps {
  width: number;
  default_position: {
    x: string | number;
    y: string | number;
    anchor?: "top-left" | "top-right" | "bottom-center" | "bottom-right";
  };
  corner_radius: number;
  key_corner_radius: number;
  shadow: boolean;
  key_style: "filled" | "outline";
  animations: {
    onOpen: MenuInAnimationName;
    onClose: MenuOutAnimationName;
  };
  colors: {
    background: string;
    primary: string;
    text: string;
    key_background: string;
    key_text: string;
    key_border: string;
  };
  font: string;
}

export interface NotificationThemeProps {
  width: number;
  default_position: { x: string | number; y: string | number; anchor?: "top-left" | "top-right" | "bottom-center" | "bottom-right" };
  corner_radius: number;
  shadow: boolean;
  max_visible: number;
  duration: number;
  animations: {
    onOpen: MenuInAnimationName;
    onClose: MenuOutAnimationName;
  };
  colors: {
    background: string;
    primary: string;
    text: string;
    muted: string;
    success: string;
    warning: string;
    error: string;
  };
  font: string;
}

export interface ThemeProps {
  menu: MenuThemeProps;
  info: InfoThemeProps;
  context: ContextThemeProps;
  modal: ModalThemeProps;
  help: HelpThemeProps;
  notifications: NotificationThemeProps;
  skillcheck?: Partial<SkillCheckThemeProps>;
  interaction?: Partial<InteractionThemeProps>;
  radial?: Partial<RadialThemeProps>;
}

export const DEFAULT_THEME: ThemeProps = {
  notifications: {
    width: 9.5,
    default_position: { x: "96.2%", y: "96.2%", anchor: "bottom-right" },
    corner_radius: 0.75,
    shadow: true,
    max_visible: 3,
    duration: 5000,
    animations: { onOpen: "slideInRight", onClose: "slideOutRight" },
    colors: {
      background: "rgba(18, 18, 20, 0.96)",
      primary: "#FF3837",
      text: "#FFFFFF",
      muted: "#B7B7C0",
      success: "#5AD69A",
      warning: "#F2BD62",
      error: "#FF6374",
    },
    font: "https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,100..900;1,100..900&display=swap",
  },
  menu: {
    width: 9.5,
    default_position: {
      x: "3.8%",
      y: "3.8%",
    },
    display_banner: true,
    display_informations: true,
    display_controls_indicator: true,
    display_breadcrumb: true,
    description_position: "item",
    corner_radius: 0.5,
    perspective: false,
    gap: true,
    padding: true,
    shadow: true,
    hover_style: "default",
    checkbox_style: "advanced",
    list_scroll_speed: 30,
    animations: {
      onOpen: "popIn",
      onClose: "popOut",
      onItems: "fadeIn",
      onText: "fadeIn",
      onSwitch: true,
      onScroll: true,
      onSelect: true,
    },
    colors: {
      background: "rgba(18, 18, 18, 0.5)",
      primary: "#FF3837",
      secondary: "#222222",
      informations: "#121212",
      controls_indicator: "#121212",
      title: "#FFFFFF",
      subtitle: "#FFFFFF",
      description: "#FFFFFF",
      items: {
        label: "#FFFFFF",
        description: "#FFFFFF",
      },
      items_counter: "#FFFFFF",
      breadcrumb: "#ABABB5",
    },
    sound: true,
    font: "https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,100..900;1,100..900&display=swap",
    max_visible_items: 10,
  },
  info: {
    width: 9.5,
    default_position: {
      x: "96.2%",
      y: "3.8%",
      anchor: "top-right",
    },
    corner_radius: 0.5,
    perspective: false,
    shadow: true,
    animations: {
      onOpen: "popIn",
      onClose: "popOut",
      onUpdate: "fadeIn",
    },
    colors: {
      primary: "#FF3837",
      background: "rgba(18, 18, 18, 0.92)",
      text: "#FFFFFF",
    },
    font: "https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,100..900;1,100..900&display=swap",
  },
  help: {
    width: 30,
    default_position: {
      x: "3.8%",
      y: "3.8%",
    },
    corner_radius: 0.6,
    key_corner_radius: 0.35,
    shadow: true,
    key_style: "filled",
    animations: {
      onOpen: "slideInBottom",
      onClose: "slideOutBottom",
    },
    colors: {
      background: "rgba(18, 18, 18, 0.92)",
      primary: "#FF3837",
      text: "#FFFFFF",
      key_background: "#F1F2F4",
      key_text: "#191B20",
      key_border: "rgba(255, 255, 255, 0.8)",
    },
    font: "https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,100..900;1,100..900&display=swap",
  },
  context: {
    width: 14,
    display_banner: true,
    description_position: "item",
    corner_radius: 0.5,
    perspective: false,
    padding: true,
    gap: true,
    shadow: true,
    hover_style: "modern",
    checkbox_style: "default",
    animations: {
      onOpen: "popIn",
      onClose: "popOut",
      onItems: "fadeIn",
      onSelect: true,
    },
    colors: {
      background: "rgba(18, 18, 18, 0.92)",
      primary: "#FF3837",
      secondary: "#222222",
      description_background: "#222222",
      items: {
        label: "#FFFFFF",
        description: "#FFFFFF",
      },
    },
    sound: true,
    font: "https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,100..900;1,100..900&display=swap",
    max_visible_items: 8,
  },
  modal: {
    width: 28,
    max_height: 82,
    corner_radius: 0.85,
    field_corner_radius: 0.55,
    button_corner_radius: 0.55,
    padding: 1.2,
    gap: 0.7,
    input_height: 3.1,
    button_height: 3.2,
    border_width: 1,
    shadow: true,
    animations: {
      onOpen: "popIn",
      onClose: "popOut",
      onItems: "slideInBottom",
    },
    colors: {
      overlay: "rgba(0, 0, 0, 0.82)",
      background: "#121212",
      surface: "#1A1A1D",
      surface_hover: "#222226",
      input: "#101012",
      input_hover: "#151518",
      input_focus: "#19191D",
      primary: "#FF3837",
      primary_text: "#FFFFFF",
      text: "#FFFFFF",
      muted: "#90909A",
      placeholder: "#62626C",
      border: "rgba(255, 255, 255, 0.08)",
      error: "#FF5A67",
      success: "#35D07F",
      cancel: "#2A2A2F",
      cancel_text: "#FFFFFF",
    },
    typography: {
      title_size: 1.35,
      description_size: 0.78,
      label_size: 0.82,
      input_size: 0.82,
      hint_size: 0.68,
      button_size: 0.68,
    },
    font: "https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,100..900;1,100..900&display=swap",
  },
};
