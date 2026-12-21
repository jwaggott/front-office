'use strict';
// Static-host adaptations: no requests to server-only APIs and no fake submissions.
if (globalThis.FRONT_OFFICE_STATIC) {
  routeURL = function () {
    const url = new URL('.', location.href);
    url.search = ''; url.hash = '';
    return url;
  };
  privacyCopy = function () {
    return '<p>This GitHub Pages edition keeps careers in this browser. Feedback downloads create a local text file; no report is sent to a server. You choose whether to share it.</p>';
  };
  Feedback.open = function (context) {
    Feedback.pagesContext = context;
    modal('Share feedback', '<p>Download your comments as a text file to share with the creator.</p><label>Feedback type<select id="fbKind"><option value="confusing">Something was confusing</option><option value="bug">A bug or unexpected result</option><option value="suggestion">An idea or suggestion</option><option value="praise">Something I enjoyed</option></select></label><label>Your feedback<textarea id="fbMessage" rows="5" maxlength="5000"></textarea></label><p id="fbStatus" role="status"></p><div class="inline">'+btn('Download feedback','download-feedback','class="primary"')+'</div>');
  };
  Feedback.downloadCopy = function () {
    const context = Feedback.pagesContext || {};
    download('front-office-feedback.txt', 'Front Office feedback\nVersion: V7.1 GitHub Pages\nScreen: '+(context.screen||'start')+'\nType: '+$('fbKind').value+'\n\n'+$('fbMessage').value);
  };
  Feedback.send = function () { $('fbStatus').textContent='Use Download feedback to save and share your comments.'; };
}
