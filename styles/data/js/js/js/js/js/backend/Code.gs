function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName('SpeechPracticeLog');

    if (!sheet) {
      sheet = ss.insertSheet('SpeechPracticeLog');
      sheet.appendRow([
        'วันเวลาที่บันทึก',
        'ชื่อนักเรียน',
        'ชั้นเรียน',
        'หมวดหมู่',
        'ตัวอักษร/สระ',
        'เวลาเปล่งเสียง (วินาที)',
        'ดาวสะสมรวม'
      ]);
      sheet.getRange(1, 1, 1, 7).setFontWeight('bold');
    }

    sheet.appendRow([
      new Date(),
      payload.studentName || '-',
      payload.className || '-',
      payload.category || '-',
      payload.letter || '-',
      payload.durationSec || 0,
      payload.totalStars || 0
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ status: 'ok' }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ status: 'running', service: 'AR Speech Therapy Cloud API' }))
    .setMimeType(ContentService.MimeType.JSON);
}
