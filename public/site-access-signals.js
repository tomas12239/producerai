(function () {
  try {
    var timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    var languages = Array.isArray(navigator.languages) ? navigator.languages.slice(0, 10) : [];
    if (navigator.language && languages.indexOf(navigator.language) === -1) languages.push(navigator.language);
    var value = JSON.stringify({ timezone: timezone, languages: languages });
    var name = "producer_ai_access_signals=";
    var existing = document.cookie.split("; ").find(function (part) { return part.indexOf(name) === 0; });
    if (existing && decodeURIComponent(existing.slice(name.length)) === value) return;
    document.cookie = name + encodeURIComponent(value) + "; Path=/; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "");
    var usTimezone = /^(America\/(New_York|Detroit|Kentucky\/[^/]+|Indiana\/[^/]+|Chicago|Menominee|North_Dakota\/[^/]+|Denver|Boise|Phoenix|Los_Angeles|Indianapolis|Louisville|Fort_Wayne|Knox_IN|Shiprock|Atka|Anchorage|Juneau|Sitka|Metlakatla|Yakutat|Nome|Adak)|US\/(Eastern|Central|Mountain|Arizona|Pacific|Alaska|Aleutian|Hawaii)|Pacific\/Honolulu)$/.test(timezone);
    if (usTimezone && document.cookie.indexOf(name) !== -1) location.replace(location.href);
  } catch (_) { /* Browser hints must not make the site unusable. */ }
})();
