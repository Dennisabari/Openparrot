// activeTab grants access only when the operator invokes our toolbar action.
chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ windowId: tab.windowId });
});
