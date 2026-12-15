importScripts('config.js', 'parse.js');
chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  chrome.contextMenus.create({ id: 'decode', title: 'Decode this candidate\'s work permit', contexts: ['selection'] });
  chrome.contextMenus.create({ id: 'emp', title: 'Check "%s" for H-1B history', contexts: ['selection'] });
  chrome.contextMenus.create({ id: 'jd', title: 'Check this job posting for risky visa wording', contexts: ['selection'] });
  chrome.contextMenus.create({ id: 'watch', title: 'Open my visa watchlist', contexts: ['page', 'action'] });
});
chrome.contextMenus.onClicked.addListener((info, tab) => {
  // Open the panel first: Chrome only allows this inside the click handler.
  chrome.sidePanel.open({ windowId: tab.windowId });
  const sel = (info.selectionText || '').trim();
  let job;
  if (info.menuItemId === 'decode') job = { hash: self.vdHash(sel) };
  else if (info.menuItemId === 'emp') job = { hash: 'emp', fill: { tab: 'emp', text: sel } };
  else if (info.menuItemId === 'jd') job = { hash: 'jd', fill: { tab: 'jd', text: sel } };
  else job = { hash: 'watch' };
  job.t = Date.now();
  chrome.storage.session.set({ job });
});
