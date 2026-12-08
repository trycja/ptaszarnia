// Pobiera wiele zdjęć gatunku z Wikimedia Commons (z autorem i licencją).
const photoCache = new Map();

function textOf(html) {
  return html ? new DOMParser().parseFromString(html, "text/html").body.textContent.trim() : "";
}

async function fetchPhotos(scientificName, limit = 12) {
  if (photoCache.has(scientificName)) return photoCache.get(scientificName);
  const promise = (async () => {
    const url = new URL("https://commons.wikimedia.org/w/api.php");
    url.search = new URLSearchParams({
      action: "query", generator: "search", gsrsearch: `${scientificName} filetype:bitmap`,
      gsrnamespace: "6", gsrlimit: String(limit), prop: "imageinfo",
      iiprop: "url|extmetadata", iiurlwidth: "1000", format: "json", origin: "*"
    });
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Wikimedia Commons: HTTP ${response.status}`);
    const data = await response.json();
    const pages = Object.values((data.query && data.query.pages) || {}).sort((a, b) => a.index - b.index);
    const photos = [];
    for (const page of pages) {
      const info = page.imageinfo && page.imageinfo[0];
      const meta = info && info.extmetadata;
      if (!info || !info.thumburl || !meta) continue;
      const license = textOf(meta.LicenseShortName && meta.LicenseShortName.value);
      const artist = textOf(meta.Artist && meta.Artist.value);
      if (!license || !artist) continue;
      let image, source;
      try { image = new URL(info.thumburl); source = new URL(info.descriptionurl); } catch { continue; }
      if (image.protocol !== "https:" || !/(^|\.)wikimedia\.org$/.test(image.hostname) || source.hostname !== "commons.wikimedia.org") continue;
      photos.push({ src: image.href, source: source.href, artist, license });
    }
    if (!photos.length) throw new Error("Brak zdjęć.");
    return photos;
  })();
  photoCache.set(scientificName, promise);
  promise.catch(() => photoCache.delete(scientificName));
  return promise;
}
