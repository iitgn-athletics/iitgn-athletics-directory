/**
 * Google Apps Script backend for IITGN Athletics Directory.
 *
 * Required Script Properties (Project Settings -> Script Properties):
 * - GITHUB_TOKEN: Fine-grained PAT with Contents: Read & Write on the repo
 * - GITHUB_OWNER: GitHub org or username (e.g. "iitgn-athletics")
 * - GITHUB_REPO:  Repository name (e.g. "athletics-directory")
 */

const SHEET_HEADERS = [
  "Full Name",
  "Status",
  "Graduation Year",
  "Program",
  "Category",
  "Events",
  "Personal Best",
  "Inter-IIT Medals",
  "Phone",
  "Show Phone",
  "Photo Filename",
  "LinkedIn",
  "Instagram",
  "Approved",
];

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Athletics Directory")
    .addItem("Publish to Website", "triggerPublish")
    .addToUi();
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ ok: false, error: "Empty request body." });
    }

    const payload = JSON.parse(e.postData.contents);

    // Honeypot check
    if (payload.website && String(payload.website).trim() !== "") {
      return jsonResponse_({ ok: false, error: "Submission rejected." });
    }

    // Direct add/edit from Inter-IIT Medals page (supports relay legs, summary, photo, video)
    if (payload.action === "upsertMedal" && payload.entry) {
      const entryId = upsertMedalShowcaseEntry_(payload.entry);
      return jsonResponse_({
        ok: true,
        entryId,
        message: "Medal highlight saved and publish triggered.",
      });
    }

    // Required fields validation
    const categories = Array.isArray(payload.categories)
      ? payload.categories.map((c) => String(c).trim()).filter(Boolean)
      : String(payload.categories || "")
          .split(",")
          .map((c) => c.trim())
          .filter(Boolean);

    const name = String(payload.name || "").trim();
    const status = String(payload.status || "").trim().toLowerCase();
    const batch = String(payload.batch || "").trim();
    const events = String(payload.events || "").trim();

    if (!name || !status || !batch) {
      return jsonResponse_({
        ok: false,
        error: "Missing required fields (name, status, graduation year).",
      });
    }

    const normalizedPhone = normalizePhone_(payload.phone);
    const showPhone =
      payload.showPhone === true ||
      String(payload.showPhone || "").trim().toLowerCase() === "yes"
        ? "Yes"
        : "No";

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    const colMap = ensureHeaders_(sheet);

    const existingRowIndex = findMatchingRow_(sheet, colMap, normalizedPhone, name, batch);

    if (!existingRowIndex && (categories.length === 0 || !events)) {
      return jsonResponse_({
        ok: false,
        error: "Missing required fields for new profile (categories, events).",
      });
    }

    let photoFilename = existingRowIndex && colMap["Photo Filename"]
      ? String(sheet.getRange(existingRowIndex, colMap["Photo Filename"]).getValue() || "").trim()
      : "";

    if (payload.photoBase64 && String(payload.photoBase64).trim() !== "") {
      const slug = slugify_(name) || "member";
      photoFilename = `${slug}-${batch}.jpg`;
      const base64Clean = String(payload.photoBase64)
        .replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "")
        .trim();
      putGitHubFile_(`assets/photos/${encodeURIComponent(photoFilename)}`, base64Clean, `chore: upload photo for ${name}`);
    }

    if (Array.isArray(payload.medalEntries) && payload.medalEntries.length > 0) {
      syncMedalEntriesToGitHub_(payload.medalEntries, name);
    }

    const rowData = {
      "Full Name": name,
      Status: status,
      "Graduation Year": batch,
      Program: String(payload.program || "").trim(),
      Category: categories.join(", "),
      Events: events,
      "Personal Best": String(payload.pb || "").trim(),
      "Inter-IIT Medals": String(payload.medals || "").trim(),
      Phone: normalizedPhone,
      "Show Phone": showPhone,
      "Photo Filename": photoFilename,
      LinkedIn: String(payload.linkedin || "").trim(),
      Instagram: String(payload.instagram || "").trim(),
      Approved: "Yes",
    };

    const targetRow = existingRowIndex || sheet.getLastRow() + 1;
    const width = Object.keys(colMap).length;
    const rowValues = new Array(width).fill("");
    if (existingRowIndex) {
      const current = sheet.getRange(existingRowIndex, 1, 1, width).getValues()[0];
      for (let i = 0; i < width; i++) rowValues[i] = current[i];
    }

    Object.keys(rowData).forEach((header) => {
      if (!colMap[header]) return;
      const nextVal = rowData[header];
      // Preserve existing cell values when updating and the incoming optional field is blank
      if (existingRowIndex && nextVal === "" && header !== "Show Phone") {
        return;
      }
      rowValues[colMap[header] - 1] = nextVal;
    });

    sheet.getRange(targetRow, 1, 1, width).setValues([rowValues]);

    dispatchWorkflow_();

    return jsonResponse_({
      ok: true,
      message: "Profile saved and publish triggered.",
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
}

function triggerPublish() {
  dispatchWorkflow_();
  try {
    SpreadsheetApp.getActiveSpreadsheet().toast(
      "Website sync triggered. Changes will appear in ~30 seconds.",
      "Athletics Directory",
      5
    );
  } catch (_) {
    // No UI context when executed outside spreadsheet UI
  }
}

function getGitHubConfig_() {
  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty("GITHUB_TOKEN");
  const owner = props.getProperty("GITHUB_OWNER");
  const repo = props.getProperty("GITHUB_REPO");
  if (!token || !owner || !repo) {
    throw new Error("Missing GITHUB_TOKEN, GITHUB_OWNER, or GITHUB_REPO in Script Properties.");
  }
  return { token, owner, repo };
}

function getGitHubHeaders_(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

function getGitHubFile_(repoPath) {
  const { token, owner, repo } = getGitHubConfig_();
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${repoPath}`;
  const resp = UrlFetchApp.fetch(url, {
    method: "get",
    headers: getGitHubHeaders_(token),
    muteHttpExceptions: true,
  });
  if (resp.getResponseCode() !== 200) {
    return null;
  }
  return JSON.parse(resp.getContentText());
}

function putGitHubFile_(repoPath, base64Content, commitMessage, knownSha) {
  const { token, owner, repo } = getGitHubConfig_();
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${repoPath}`;
  const headers = getGitHubHeaders_(token);

  let sha = knownSha || null;
  if (!sha) {
    const existing = getGitHubFile_(repoPath);
    sha = existing ? existing.sha || null : null;
  }

  const body = {
    message: commitMessage,
    content: base64Content,
  };
  if (sha) {
    body.sha = sha;
  }

  const putResp = UrlFetchApp.fetch(url, {
    method: "put",
    contentType: "application/json",
    headers,
    payload: JSON.stringify(body),
    muteHttpExceptions: true,
  });
  const code = putResp.getResponseCode();
  if (code < 200 || code >= 300) {
    throw new Error(`GitHub file upload failed (${code}): ${putResp.getContentText()}`);
  }
}

function readMedalsDoc_() {
  const fileInfo = getGitHubFile_("medals.json");
  let medalsDoc = { entries: [] };
  let medalsSha = null;
  if (fileInfo && fileInfo.content) {
    medalsSha = fileInfo.sha || null;
    const decoded = Utilities.newBlob(Utilities.base64Decode(fileInfo.content)).getDataAsString("UTF-8");
    const parsed = JSON.parse(decoded);
    if (parsed && Array.isArray(parsed.entries)) {
      medalsDoc = parsed;
    }
  }
  return { medalsDoc, medalsSha };
}

function uploadMedalMedia_(entryId, eventName, raw) {
  let podiumPhotoPath = "";
  let videoPath = "";
  if (raw.podiumPhotoBase64 && String(raw.podiumPhotoBase64).trim()) {
    const photoFile = `${entryId}-podium.jpg`;
    const cleanPhoto = String(raw.podiumPhotoBase64).replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "").trim();
    putGitHubFile_(`assets/medals/${encodeURIComponent(photoFile)}`, cleanPhoto, `chore: upload podium photo for ${eventName}`);
    podiumPhotoPath = `assets/medals/${photoFile}`;
  }
  if (raw.videoBase64 && String(raw.videoBase64).trim()) {
    const ext = /^(mp4|mov|webm)$/i.test(String(raw.videoExt || "")) ? String(raw.videoExt).toLowerCase() : "mp4";
    const videoFile = `${entryId}.${ext}`;
    const cleanVideo = String(raw.videoBase64).replace(/^data:[^;]+;base64,/, "").trim();
    putGitHubFile_(`assets/medals/${encodeURIComponent(videoFile)}`, cleanVideo, `chore: upload medal video for ${eventName}`);
    videoPath = `assets/medals/${videoFile}`;
  } else if (raw.videoUrl && String(raw.videoUrl).trim()) {
    videoPath = String(raw.videoUrl).trim();
  }
  return { podiumPhotoPath, videoPath };
}

function upsertMedalShowcaseEntry_(raw) {
  const medal = String(raw.medal || "").trim();
  const eventName = String(raw.event || "").trim();
  const year = Number(raw.year);
  if (!medal || !eventName || !year) {
    throw new Error("Missing required medal fields (medal, event, year).");
  }

  const { medalsDoc, medalsSha } = readMedalsDoc_();
  const requestedId = String(raw.id || "").trim();
  const eventStem = normalizeEventStem_(eventName);
  const baseId = requestedId || slugify_(`inter-iit-${year}-${eventStem || eventName}`);

  let existing = medalsDoc.entries.find((e) => {
    if (requestedId && e.id === requestedId) return true;
    if (!requestedId && e.id === baseId) return true;
    const eStem = normalizeEventStem_(e.event);
    return Number(e.year) === year && String(e.medal || "").toLowerCase() === medal.toLowerCase() && eStem === eventStem;
  });

  const entryId = existing ? (existing.id || baseId) : baseId;
  const media = uploadMedalMedia_(entryId, eventName, raw);
  const meet = String(raw.meet || "").trim() || `Inter-IIT Sports Meet ${year}`;
  const summary = String(raw.summary || "").trim();
  const rawLegs = Array.isArray(raw.legs) ? raw.legs : [];
  const legs = rawLegs
    .map((l, idx) => {
      const athlete = String((l && l.athlete) || "").trim();
      if (!athlete) return null;
      const leg = String((l && l.leg) || "").trim() || `Leg ${idx + 1}`;
      const note = String((l && l.note) || "").trim();
      return note ? { leg, athlete, note } : { leg, athlete };
    })
    .filter(Boolean);

  if (existing) {
    existing.id = entryId;
    existing.year = year;
    existing.medal = medal;
    existing.event = eventName;
    existing.meet = meet;
    if (summary) existing.summary = summary;
    if (media.podiumPhotoPath) existing.podiumPhoto = media.podiumPhotoPath;
    if (media.videoPath) existing.video = media.videoPath;
    if (legs.length > 0) {
      existing.legs = legs;
      delete existing.winners;
    }
  } else {
    const newEntry = {
      id: entryId,
      year,
      medal,
      event: eventName,
      meet,
      summary,
      legs,
    };
    if (media.podiumPhotoPath) newEntry.podiumPhoto = media.podiumPhotoPath;
    if (media.videoPath) newEntry.video = media.videoPath;
    medalsDoc.entries.unshift(newEntry);
  }

  const encodedJson = Utilities.base64Encode(JSON.stringify(medalsDoc, null, 2) + "\n", Utilities.Charset.UTF_8);
  putGitHubFile_("medals.json", encodedJson, `chore: update medals.json (${eventName})`, medalsSha);
  return entryId;
}

function syncMedalEntriesToGitHub_(medalEntries, athleteName) {
  const { medalsDoc, medalsSha } = readMedalsDoc_();

  let changed = false;
  medalEntries.forEach((raw) => {
    const medal = String(raw.medal || "").trim();
    const eventName = String(raw.event || "").trim();
    const year = Number(raw.year);
    const hasMedia = Boolean(
      (raw.podiumPhotoBase64 && String(raw.podiumPhotoBase64).trim()) ||
      (raw.videoBase64 && String(raw.videoBase64).trim()) ||
      (raw.videoUrl && String(raw.videoUrl).trim())
    );
    if (!medal || !eventName || !year || !hasMedia) return;

    const eventStem = normalizeEventStem_(eventName);
    const baseId = slugify_(`inter-iit-${year}-${eventStem || eventName}`);
    let existing = medalsDoc.entries.find((e) => {
      if (e.id === baseId) return true;
      const eStem = normalizeEventStem_(e.event);
      return Number(e.year) === year && String(e.medal || "").toLowerCase() === medal.toLowerCase() && eStem === eventStem;
    });

    const entryId = existing ? (existing.id || baseId) : baseId;
    const media = uploadMedalMedia_(entryId, eventName, raw);

    const isRelay = /\b(relay|4[*×x]\d+|medley)\b/i.test(eventName);

    if (existing) {
      if (media.podiumPhotoPath) existing.podiumPhoto = media.podiumPhotoPath;
      if (media.videoPath) existing.video = media.videoPath;
      if (isRelay || (Array.isArray(existing.legs) && existing.legs.length > 0)) {
        const legs = Array.isArray(existing.legs) ? existing.legs : [];
        const hasAthlete = legs.some((l) => String((l && l.athlete) || "").trim().toLowerCase() === athleteName.toLowerCase());
        if (!hasAthlete) {
          legs.push({ leg: `Leg ${legs.length + 1}`, athlete: athleteName });
        }
        existing.legs = legs;
      } else {
        const winners = Array.isArray(existing.winners) ? existing.winners : [];
        if (winners.indexOf(athleteName) === -1) winners.push(athleteName);
        existing.winners = winners;
      }
    } else if (isRelay) {
      medalsDoc.entries.unshift({
        id: entryId,
        year,
        medal,
        event: eventName,
        meet: `Inter-IIT Sports Meet ${year}`,
        podiumPhoto: media.podiumPhotoPath,
        video: media.videoPath,
        legs: [{ leg: "Leg 1", athlete: athleteName }],
      });
    } else {
      medalsDoc.entries.unshift({
        id: entryId,
        year,
        medal,
        event: eventName,
        meet: `Inter-IIT Sports Meet ${year}`,
        podiumPhoto: media.podiumPhotoPath,
        video: media.videoPath,
        winners: [athleteName],
      });
    }
    changed = true;
  });

  if (changed) {
    const encodedJson = Utilities.base64Encode(JSON.stringify(medalsDoc, null, 2) + "\n", Utilities.Charset.UTF_8);
    putGitHubFile_("medals.json", encodedJson, `chore: update medals.json from ${athleteName}`, medalsSha);
  }
}

function dispatchWorkflow_() {
  const { token, owner, repo } = getGitHubConfig_();
  const url = `https://api.github.com/repos/${owner}/${repo}/dispatches`;
  const resp = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    payload: JSON.stringify({ event_type: "directory_updated" }),
    muteHttpExceptions: true,
  });
  const code = resp.getResponseCode();
  if (code < 200 || code >= 300) {
    throw new Error(`GitHub dispatch failed (${code}): ${resp.getContentText()}`);
  }
}

function ensureHeaders_(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, SHEET_HEADERS.length).setValues([SHEET_HEADERS]);
  }
  const lastCol = Math.max(sheet.getLastColumn(), SHEET_HEADERS.length);
  const headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  const colMap = {};
  headerRow.forEach((h, idx) => {
    const key = String(h || "").trim();
    if (key) colMap[key] = idx + 1;
  });
  return colMap;
}

function findMatchingRow_(sheet, colMap, normalizedPhone, name, batch) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;

  const numCols = sheet.getLastColumn();
  const values = sheet.getRange(2, 1, lastRow - 1, numCols).getValues();
  const nameIdx = (colMap["Full Name"] || 1) - 1;
  const batchIdx = (colMap["Graduation Year"] || colMap["Batch Year"] || 3) - 1;
  const phoneIdx = (colMap["Phone"] || 8) - 1;

  const targetName = name.toLowerCase();
  const targetBatch = String(batch).trim();

  for (let i = 0; i < values.length; i++) {
    const row = values[i];
    if (normalizedPhone) {
      const rowPhone = normalizePhone_(row[phoneIdx]);
      if (rowPhone && rowPhone === normalizedPhone) {
        return i + 2;
      }
    }
    const rowName = String(row[nameIdx] || "").trim().toLowerCase();
    const rowBatch = String(row[batchIdx] || "").trim();
    if (rowName === targetName && rowBatch === targetBatch) {
      return i + 2;
    }
  }
  return null;
}

function normalizePhone_(raw) {
  if (!raw) return "";
  let digits = String(raw).trim().replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^\d{10}$/.test(digits) ? `+91${digits}` : "";
}

function normalizeEventStem_(text) {
  return String(text || "")
    .replace(/\([^)]*\)/g, "")
    .replace(/(\d)\s*[*×x]\s*(\d)/gi, "$1x$2")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function slugify_(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
