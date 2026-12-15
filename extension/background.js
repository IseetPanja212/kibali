importScripts('config.js');
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: 'decode', title: 'Decode work authorization', contexts: ['selection', 'page'] });
  chrome.contextMenus.create({ id: 'employer', title: 'Check "%s" for H-1B history', contexts: ['selection'] });
});
chrome.contextMenus.onClicked.addListener((info) => {
  const anchor = info.menuItemId === 'employer' ? '#emp' : '';
  chrome.tabs.create({ url: self.DECODER_URL + anchor });
});
