"use strict";

const english = {
  "Bản đồ": "Map",
  "Tuần tra": "Patrol",
  "Nhật ký": "Field log",
  "Báo cáo": "Reports",
  "↑ Mở ảnh": "↑ Open image",
  "Khu khảo sát": "Survey area",
  "Lớp bản đồ": "Map layer",
  "Bản đồ nhiệt": "Heatmap",
  "Vùng nghi ngờ": "Suspected areas",
  "Ảnh gốc": "Source imagery",
  "Toàn khu": "Fit area",
  "Bản đồ khảo sát": "Survey map",
  "Phóng to": "Zoom in",
  "Thu nhỏ": "Zoom out",
  "Lưu ô": "Save tile",
  "Điều chỉnh độ nhạy": "Adjust sensitivity",
  "Ít báo nhầm": "Fewer false alarms",
  "Ít bỏ sót": "Fewer missed detections",
  "Độ nhạy": "Sensitivity",
  "Đặt lại": "Reset",
  "Điểm cần kiểm tra": "Inspection points",
  "Số điểm muốn kiểm tra": "Number of inspection points",
  "Áp dụng": "Apply",
  "Khoảng cách giữa các điểm": "Minimum spacing between points",
  "Không giới hạn": "No minimum",
  "Vị trí đội tuần tra": "Patrol team location",
  "Lấy GPS": "Use GPS",
  "Đặt trên bản đồ": "Set on map",
  "Chỉ đi các điểm chưa kiểm tra": "Visit unchecked points only",
  "Quay về điểm xuất phát": "Return to start",
  "Quãng đường ước tính theo đường thẳng. Cần kiểm tra lối đi và địa hình trước khi tuần tra.": "Distances are straight-line estimates. Check trails and terrain before setting out.",
  "Lập tuyến tuần tra": "Plan patrol route",
  "Xem nhật ký": "View field log",
  "Kết quả thực địa": "Field results",
  "Lọc kết quả": "Filter results",
  "Tất cả": "All",
  "Chưa kiểm tra": "Unchecked",
  "Có cây chết": "Dead trees found",
  "Không thấy cây chết": "No dead trees found",
  "Ô ảnh lưu thủ công": "Manually saved tiles",
  "Tải CSV": "Download CSV",
  "Tiến độ kiểm tra": "Inspection progress",
  "In / Lưu PDF": "Print / Save PDF",
  "Bàn giao cho đội tuần tra": "Share with the patrol team",
  "Tuyến KML": "KML route",
  "Điểm GeoJSON": "GeoJSON points",
  "Kiểm tra vùng dễ bỏ sót": "Review potential misses",
  "Chỉ dùng cho ảnh đã có nhãn đối chiếu. Mỗi ô 14 × 14 pixel được chấm theo mức bỏ sót và độ tin cậy trung bình tại các pixel cây chết đã biết. Màu đỏ biểu thị nơi cần xem lại. Ô không có cây chết theo nhãn được để trống.": "Available for imagery with reference labels. Each 14 × 14-pixel cell combines the miss rate and mean confidence on labelled dead-tree pixels. Red marks areas to review. Cells without labelled dead trees are blank.",
  "Vùng cần xem lại": "Areas to review",
  "Vùng nghi ngờ theo iTwin-Forest": "Suspected areas from iTwin-Forest",
  "Ảnh mẫu": "Sample imagery",
  "Wang và cộng sự": "Wang et al.",
  "Đối chiếu kỹ thuật": "Technical review",
  "Mở Google Maps ↗": "Open Google Maps ↗",
  "Kết quả kiểm tra": "Inspection result",
  "Ghi chú": "Notes",
  "Mô tả tình trạng tại hiện trường": "Describe what you found on site",
  "Ảnh thực địa": "Field photo",
  "Bỏ ảnh": "Remove photo",
  "Lưu trên trình duyệt này theo mô hình, điều kiện và ngưỡng.": "Saved in this browser for the current model and threshold.",
  "Hủy": "Cancel",
  "Lưu kết quả": "Save result",
  "Kiểm tra ảnh GeoTIFF": "Inspect a GeoTIFF",
  "Chọn ảnh có tọa độ, ba kênh đầu R, G, B 8-bit. Tối đa 64 MB và 16 triệu pixel. Ảnh được đọc ngay trên máy.": "Choose a georeferenced image with 8-bit RGB as the first three bands. Up to 64 MB and 16 million pixels. The image is read on your device.",
  "Tải một ô ảnh mẫu": "Download a sample tile",
  "Xem dự đoán đã lưu trên bản đồ": "View saved predictions on the map",
  "Đóng": "Close",
  "Tuyến tuần tra": "Patrol route",
  "Nhật ký kiểm tra": "Inspection log",
  "Báo cáo khảo sát": "Survey report",
  "Điểm xuất phát mẫu": "Sample starting point",
  "Thứ tự đi gợi ý cho tuyến nhiều điểm.": "Suggested order for a route with many stops.",
  "Vị trí đội": "Team location",
  "Kiểm tra điểm ": "Inspect point ",
  "Đội": "Team",
  "Chọn Đặt trên bản đồ để đổi điểm đi.": "Use Set on map to change the starting point.",
  "Ít dấu hiệu <i></i> Nhiều": "Fewer signs <i></i> More",
  "🟠 Vùng nghi có cây chết": "🟠 Suspected dead-tree areas",
  "Ảnh hàng không": "Aerial imagery",
  "Bỏ lưu ": "Unsave ",
  "Lưu ô ": "Save tile ",
  "Đặt thủ công": "Set manually",
  "Chạm vào ảnh để đặt vị trí đội tuần tra.": "Tap the map to set the patrol team's location.",
  "Hủy đặt": "Cancel placement",
  "Đang lấy vị trí…": "Getting your location…",
  "Thiết bị chưa hỗ trợ GPS. Hãy chọn điểm trên ảnh.": "GPS is unavailable on this device. Set a point on the map.",
  "Bạn ở ngoài khu đang mở. Vị trí đội chưa đổi. Hãy đặt điểm trên bản đồ để thử.": "You're outside this survey area. Set a point on the map to try a route.",
  "Chưa lấy được GPS. Kiểm tra quyền vị trí hoặc đặt điểm trên ảnh.": "Could not get your location. Check location permissions or set a point on the map.",
  "Ô đã lưu": "Saved tile",
  "Không có điểm phù hợp.": "No matching points.",
  "Chọn ô trên bản đồ rồi bấm Lưu ô.": "Select a tile on the map, then choose Save tile.",
  "Diện tích trên là ước tính từ ảnh, chưa phải diện tích cây chết đã xác nhận.": "This is an estimate from imagery. Field inspections confirm which areas contain dead trees.",
  "Không còn điểm cần kiểm tra.": "No points left to inspect.",
  "Tuyến đề xuất": "Suggested route",
  "Lưu riêng theo ô trên trình duyệt này.": "Saved for this tile in your browser.",
  "Lưu trên máy này theo mức nhạy đang chọn.": "Saved on this device for the current sensitivity setting.",
  "Chọn ảnh JPG, PNG hoặc WebP dưới 15 MB.": "Choose a JPG, PNG or WebP photo under 15 MB.",
  "Không lưu được. Kiểm tra bộ nhớ trình duyệt hoặc bỏ ảnh.": "Could not save. Check browser storage or remove the photo.",
  "Đang đọc ảnh…": "Reading image…",
  "Ảnh vượt quá 64 MB.": "The image exceeds 64 MB.",
  "Kích thước ảnh không phù hợp.": "Unsupported image dimensions.",
  "Thiếu hệ tọa độ hoặc thông tin định vị.": "Missing coordinate system or georeferencing.",
  "Cần ba kênh đầu RGB 8-bit.": "The first three bands must be 8-bit RGB.",
  "Không có pixel hợp lệ.": "No valid pixels.",
  "Cảnh báo màu ảnh khác xa mẫu nguồn. ": "Image colours differ substantially from the reference. ",
  "Màu ảnh trong khoảng tham chiếu. ": "Image colours are within the reference range. ",
  "So với ảnh rừng Colorado. ": "Compared with Colorado forest imagery. ",
  "Chưa có dự đoán cho ảnh này. Chỉ xem trước.": "Preview only. No saved predictions for this image.",
  "Không đọc được GeoTIFF. ": "Could not read the GeoTIFF. ",
  "Không mở được dữ liệu khu khảo sát": "Could not load survey area data",
  "Ô ảnh ": "Tile ",
  "Tâm ô · ": "Tile centre · ",
  " · RGB trung bình ": " · Mean RGB ",
  "Khớp ": "Matched ",
  "iTwin Forest · Báo cáo khảo sát": "iTwin-Forest · Survey report",
  "TreeFinder · Wang và cộng sự · CC BY 4.0": "TreeFinder · Wang et al. · CC BY 4.0",
  "Vị trí ": "Point ",
  "Ngưỡng {threshold} · {state} {site} ({split}). Lớp rà soát dùng nhãn có sẵn.": "Threshold {threshold} · {state} {site} ({split}). The review layer uses reference labels.",
  "{count} điểm · {distance} m": "{count} stops · {distance} m",
  "Chặng về điểm xuất phát: {distance} m.": "Return leg: {distance} m.",
  "Chặng {leg} · {distance} m đến điểm {point}": "Leg {leg} · {distance} m to point {point}",
  "Điểm {point} · {area} m²": "Point {point} · {area} m²",
  "Danh sách ưu tiên ở mức nhạy {level}. Ghi chú và ảnh lưu trên trình duyệt này.": "Priority list at sensitivity {level}. Notes and photos are saved in this browser.",
  "Đã kiểm tra {done}/{total} điểm ưu tiên. Khu khảo sát có {clusters} cụm nghi ngờ với tổng diện tích {area} m², bằng {percent}% diện tích toàn khu.": "Inspected {done}/{total} priority points. The survey area contains {clusters} suspected clusters covering {area} m², or {percent}% of the area.",
  "KML gồm {count} điểm theo thứ tự đi từ vị trí đội ({team}), khoảng {distance} m đường thẳng.": "KML contains {count} stops in order from the team location ({team}), about {distance} m in straight-line distance.",
  "Đã tính cả đường về.": "Includes the return leg.",
  "GeoJSON gồm tất cả điểm ưu tiên.": "GeoJSON includes all priority points.",
  "{count} / {limit} điểm · {spacing}": "{count} / {limit} points · {spacing}",
  "Cách nhau ít nhất {distance} m": "At least {distance} m apart",
  "Không giới hạn khoảng cách": "No minimum spacing",
  "Mức {level} · Lớp nhiệt luôn giữ nguyên. Đổi độ nhạy sẽ thay đổi vùng nghi ngờ và danh sách điểm. Trở về mức cũ để xem lại ghi chú.": "Level {level} · The heatmap stays the same. Sensitivity changes the suspected areas and inspection points. Return to the previous level to see its notes.",
  "{count} cụm · {area} m² nghi ngờ": "{count} clusters · {area} m² of suspected damage",
  "Đã kiểm tra {done} / {total} điểm ưu tiên": "Inspected {done} / {total} priority points",
  ". Điểm ": ". Point ",
  " · Mức nhạy ": " · Sensitivity ",
  "{distance} m đến điểm {point}": "{distance} m to point {point}",
  "{distance} m về điểm xuất phát": "{distance} m back to the starting point",
  "{state} / Hoa Kỳ · {area}": "{state} / United States · {area}",
  "Đã phân tích {count} ô ảnh · {area}": "{count} analysed tiles · {area}",
  "train": "training",
  "val": "validation",
  "test": "held-out test"
};

let language = "vi";
try {
  if (localStorage.getItem("itwin-language") === "en") language = "en";
} catch {}
const locale = () => language === "en" ? "en-US" : "vi-VN";

function t(key, values = {}) {
  const template = language === "en" ? (english[key] ?? key) : key;
  return template.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? "");
}

function translatePage() {
  document.documentElement.lang = language;
  for (const element of document.querySelectorAll("[data-i18n]")) {
    element.textContent = t(element.dataset.i18n);
  }
  for (const element of document.querySelectorAll("[data-i18n-aria]")) {
    element.setAttribute("aria-label", t(element.dataset.i18nAria));
  }
  for (const element of document.querySelectorAll("[data-i18n-placeholder]")) {
    element.placeholder = t(element.dataset.i18nPlaceholder);
  }
  for (const element of document.querySelectorAll("[data-i18n-alt]")) {
    element.alt = t(element.dataset.i18nAlt);
  }
  document.getElementById("langToggle").setAttribute("aria-pressed", String(language === "en"));
}

window.addEventListener("DOMContentLoaded", () => {
  translatePage();
  document.getElementById("langToggle").onclick = () => {
    language = language === "en" ? "vi" : "en";
    try { localStorage.setItem("itwin-language", language); } catch {}
    translatePage();
    window.dispatchEvent(new Event("languagechange"));
  };
});
