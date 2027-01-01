import type { Language } from "../../src/help/explain.ts";

/** Interface text. Vietnamese and Russian still need a native speaker's check. */
const en = {
  chooseLanguage: "Choose your language", languageWhy: "The app uses it for menus and translations.", next: "Continue",
  microphoneTitle: "Arkipuhe needs your microphone", microphoneWhy: "It turns the Finnish around you into text.",
  privateTitle: "Private mode is on", privateText: "Captions stay on this phone. No sound is saved.",
  askTitle: "Ask first", askText: "Tell the other person before you caption them.",
  professional: "For medical, legal and official meetings, use a professional interpreter.",
  allow: "Allow the microphone", type: "Not now, I will type", settings: "Open settings",
  waiting: "Listening for Finnish", noisy: "Hard to hear. Move the phone closer.", dotted: "Dotted word: not sure. Tap to check.",
  pause: "Pause", resume: "Continue", paused: "Paused", onPhone: "On this phone only", size: "Text size", starting: "Getting ready. The first start takes a moment.",
  heard: "You heard", spoken: "Spoken", standard: "Standard", save: "Save to my words", saved: "Saved to your words", close: "Close",
  unsure: "The app is not sure about this word.", already: "This word is the same in standard Finnish.", noVoice: "This phone has no Finnish voice. You can add one in its text-to-speech settings.",
  packTitle: "Translation is not on this phone yet", packText: "It is about 60 MB and works offline afterwards.", download: "Download", downloading: "Downloading", packFailed: "The download stopped. Check your connection and try again.", later: "Use captions without it",
  typeHere: "Type a Finnish sentence", show: "Show", failed: "Something went wrong. Close the app and open it again.", change: "Change language",
  a11yStandard: "standard", a11yUnsure: "not sure",
};
export type Words = typeof en;

const vi: Words = {
  chooseLanguage: "Chọn ngôn ngữ của bạn", languageWhy: "Ứng dụng dùng ngôn ngữ này cho menu và bản dịch.", next: "Tiếp tục",
  microphoneTitle: "Arkipuhe cần dùng micro", microphoneWhy: "Ứng dụng chuyển tiếng Phần Lan quanh bạn thành chữ.",
  privateTitle: "Chế độ riêng tư đang bật", privateText: "Phụ đề chỉ ở trên điện thoại này. Không lưu âm thanh.",
  askTitle: "Hãy hỏi trước", askText: "Cho người đối diện biết trước khi bạn bật phụ đề.",
  professional: "Với cuộc hẹn y tế, pháp lý hay hành chính, hãy dùng phiên dịch viên chuyên nghiệp.",
  allow: "Cho phép dùng micro", type: "Để sau, tôi sẽ gõ chữ", settings: "Mở cài đặt",
  waiting: "Đang nghe tiếng Phần Lan", noisy: "Khó nghe. Hãy đưa điện thoại lại gần.", dotted: "Từ có chấm: chưa chắc. Chạm để xem.",
  pause: "Tạm dừng", resume: "Tiếp tục", paused: "Đã tạm dừng", onPhone: "Chỉ trên điện thoại này", size: "Cỡ chữ", starting: "Đang chuẩn bị. Lần mở đầu tiên mất một chút thời gian.",
  heard: "Bạn đã nghe", spoken: "Dạng nói", standard: "Dạng chuẩn", save: "Lưu vào từ của tôi", saved: "Đã lưu vào từ của bạn", close: "Đóng",
  unsure: "Ứng dụng chưa chắc về từ này.", already: "Từ này giống hệt trong tiếng Phần Lan chuẩn.", noVoice: "Điện thoại này chưa có giọng đọc tiếng Phần Lan. Bạn có thể thêm trong cài đặt chuyển văn bản thành giọng nói.",
  packTitle: "Điện thoại chưa có gói dịch", packText: "Gói khoảng 60 MB và sau đó dùng được khi không có mạng.", download: "Tải xuống", downloading: "Đang tải", packFailed: "Tải bị dừng. Hãy kiểm tra kết nối và thử lại.", later: "Dùng phụ đề không có bản dịch",
  typeHere: "Gõ một câu tiếng Phần Lan", show: "Hiện", failed: "Đã có lỗi. Hãy đóng ứng dụng rồi mở lại.", change: "Đổi ngôn ngữ",
  a11yStandard: "dạng chuẩn", a11yUnsure: "chưa chắc",
};

const ru: Words = {
  chooseLanguage: "Выберите свой язык", languageWhy: "На нём будут меню и переводы.", next: "Продолжить",
  microphoneTitle: "Arkipuhe нужен микрофон", microphoneWhy: "Приложение превращает финскую речь вокруг вас в текст.",
  privateTitle: "Приватный режим включён", privateText: "Субтитры остаются на этом телефоне. Звук не сохраняется.",
  askTitle: "Сначала спросите", askText: "Предупредите собеседника, прежде чем включать субтитры.",
  professional: "Для медицинских, юридических и официальных встреч нужен профессиональный переводчик.",
  allow: "Разрешить микрофон", type: "Не сейчас, я напишу текст", settings: "Открыть настройки",
  waiting: "Жду финскую речь", noisy: "Плохо слышно. Поднесите телефон ближе.", dotted: "Слово с точками: неточно. Нажмите, чтобы проверить.",
  pause: "Пауза", resume: "Продолжить", paused: "Пауза", onPhone: "Только на этом телефоне", size: "Размер текста", starting: "Подготовка. Первый запуск занимает немного времени.",
  heard: "Вы услышали", spoken: "Разговорно", standard: "Литературно", save: "Сохранить в мои слова", saved: "Сохранено в ваши слова", close: "Закрыть",
  unsure: "Приложение не уверено в этом слове.", already: "В литературном финском это слово такое же.", noVoice: "На телефоне нет финского голоса. Его можно добавить в настройках синтеза речи.",
  packTitle: "Перевода ещё нет на телефоне", packText: "Это около 60 МБ, потом он работает без интернета.", download: "Скачать", downloading: "Скачивание", packFailed: "Загрузка прервалась. Проверьте соединение и попробуйте снова.", later: "Субтитры без перевода",
  typeHere: "Напишите финское предложение", show: "Показать", failed: "Что-то пошло не так. Закройте приложение и откройте снова.", change: "Сменить язык",
  a11yStandard: "литературно", a11yUnsure: "неточно",
};
export const WORDS: Record<Language, Words> = { en, vi, ru };
