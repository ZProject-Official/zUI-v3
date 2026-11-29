export const sendMessage = (type: string, data: {}) => {
    window.postMessage({ type: type, data }, "*");
};