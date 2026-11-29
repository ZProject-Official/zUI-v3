import React, { type ReactElement } from "react";
import { textColor, fontsModifier } from "./data/fontModifiers";

const isDefined = (param: any): boolean => {
    return typeof param !== "undefined" && param !== null;
};

const isColor = (str: string): boolean => {
    if (!str) return false;

    if (/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{4}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/.test(str)) return true;

    if (/^rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(?:,\s*[\d.]+\s*)?\)$/.test(str)) return true;

    if (/^hsla?\(\s*\d+\s*,\s*\d+%\s*,\s*\d+%\s*(?:,\s*[\d.]+\s*)?\)$/.test(str)) return true;

    const s = new Option().style;
    s.color = str;
    return s.color !== "";
};

const parseText = (text: string | number): string[] => {
    if (typeof text === "number") {
        text = text.toString();
    }
    return text.split("\n");
};

const formatString = (text: string | null): ReactElement[] | undefined => {
    if (text) {
        const lines = parseText(text);
        return lines.map((line, index) => (
            <React.Fragment key={index}>
                <span dangerouslySetInnerHTML={{ __html: formatMD(line) }} />
                {index < lines.length - 1 && <br />}
            </React.Fragment>
        ));
    } else {
        return undefined;
    }
};

const arrowMappings = (color: string): { [key: string]: string } => ({
    "→": `<svg width="5" height="8" viewBox="0 0 5 8" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M0.75 0.75L4 4L0.75 7.25" stroke="${color}" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter"/>
</svg>`,
    "↓": `<svg width="8" height="5" viewBox="0 0 8 5" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M0.75 0.75L4 4L7.25 0.75" stroke="${color}" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter"/>
</svg>`,
    "←": `<svg width="5" height="8" viewBox="0 0 5 8" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M4.25 0.75L1 4L4.25 7.25" stroke="${color}" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter"/>
</svg>`,
    "↑": `<svg width="8" height="5" viewBox="0 0 8 5" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M0.75 4.25L4 1L7.25 4.25" stroke="${color}" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter"/>
</svg>`,
});

const formatMD = (text: string): string => {
    let everColoring = false;
    let finalText = "";
    let currentColor = "white";

    if (text) {
        for (let i = 0; i < text.length; i++) {
            if (text[i] === "~") {
                let INFO = "";
                i++;
                while (text[i] !== "~" && i < text.length) {
                    INFO += text[i];
                    i++;
                }
                if (isDefined(textColor[INFO])) {
                    currentColor = textColor[INFO];
                    finalText += everColoring
                        ? `</span><span style="color: ${currentColor}">`
                        : `<span style="color: ${currentColor}">`;
                    everColoring = true;
                } else if (isDefined(fontsModifier[INFO])) {
                    currentColor = fontsModifier[INFO];
                    finalText += everColoring
                        ? `</span><span style="${currentColor}">`
                        : `<span style="${currentColor}">`;
                    everColoring = true;
                } else if (isColor(INFO)) {
                    currentColor = INFO;
                    finalText += everColoring
                        ? `</span><span style="color: ${INFO}">`
                        : `<span style="color: ${INFO}">`;
                    everColoring = true;
                }
            } else if (arrowMappings(currentColor)[text[i]]) {
                finalText += arrowMappings(currentColor)[text[i]];
            } else {
                finalText += text[i];
            }
        }
    }

    if (everColoring) {
        finalText += "</span>";
    }
    return finalText;
};

export default formatString;
