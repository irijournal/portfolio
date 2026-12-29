// Emails you the picture whenever someone presses Send on the board.
// This runs in your own Google account, not on the website. README.md says how to set it up.

const MOST_A_DAY = 50; // so nobody can flood your inbox

function doPost(event) {
  const { picture, from } = JSON.parse(event.postData.contents);
  const [, data] = /^data:image\/jpeg;base64,([A-Za-z0-9+\/]+=*)$/.exec(picture) || [];
  if (!data || data.length > 4000000) return answer('not a picture');
  if (tooManyToday()) return answer('full');

  const name = String(from || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const board = Utilities.newBlob(Utilities.base64Decode(data), 'image/jpeg', 'board.jpg');
  MailApp.sendEmail({
    to: Session.getEffectiveUser().getEmail(), // you
    subject: (name || 'Someone') + ' made something on your board',
    body: 'The picture is attached.',
    htmlBody: '<img src="cid:board" width="480" alt="The board">',
    inlineImages: { board },
    attachments: [board],
  });
  return answer('sent');
}

// What you see when you open the address yourself.
function doGet() {
  return answer('The mailbox is ready.');
}

function tooManyToday() {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  const notes = PropertiesService.getScriptProperties();
  const today = new Date().toDateString();
  const count = notes.getProperty('day') === today ? Number(notes.getProperty('count')) : 0;
  if (count < MOST_A_DAY) notes.setProperties({ day: today, count: String(count + 1) });
  lock.releaseLock();
  return count >= MOST_A_DAY;
}

const answer = (word) => ContentService.createTextOutput(word);
