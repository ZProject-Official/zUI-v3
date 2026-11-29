const applyFont = (theme: { font: string }, type: string) => {
  const existing_link = document.querySelector(`link[data-font="custom_${type}_font"]`);
  if (existing_link) {
    existing_link.setAttribute("href", theme.font);
  } else {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = theme.font;
    link.setAttribute("data-font", `custom_${type}_font`);
    document.head.appendChild(link);
  }
  let font_name = "sans-serif";
  try {
    const family_param = new URL(theme.font).searchParams.get("family");
    font_name = family_param?.split(":")[0].replace(/\+/g, " ") || "sans-serif";
  } catch {
    console.warn(`[zUI] Invalid ${type} theme font URL: ${theme.font}`);
  }
  document.documentElement.style.setProperty(`--custom-${type}-font`, font_name);
};

export default applyFont;
