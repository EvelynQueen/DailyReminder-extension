import type { Lang, MilestoneId, ReminderKind } from "./types";

// BR-14 / RU-12: built-in notes shown when the AI is not used (no key, bad key, offline, slow, daily cap).
// Drafted by Claude (Q19a), 5 per type per language (Q19b). Approved by Evelyn on 2026-12-11.
export const FALLBACK_NOTES: Record<Lang, Record<ReminderKind, string[]>> = {
  en: {
    water: [
      "Nice sip! Your body thanks you for keeping the water coming.",
      "Hydration done. A fresh glass, a fresh mind.",
      "Great job drinking up. Small sips add up to a big win.",
      "Water break complete. You're taking good care of yourself.",
      "One more glass down. Keep that steady rhythm going.",
    ],
    stand: [
      "Up and moving! A quick stretch keeps the energy flowing.",
      "Nice stand-up break. Your back and shoulders appreciate it.",
      "Standing break done. Back to work with fresh energy.",
      "Great move! A few minutes on your feet makes a real difference.",
      "You stood up right on time. Well done!",
    ],
    eyes: [
      "Eyes rested! Looking far away gives them a well-earned break.",
      "Nice screen break. Your eyes are ready for the next task.",
      "Look-away done. A short pause keeps your focus sharp.",
      "Great job resting your eyes. Small breaks, big comfort.",
      "Screen break complete. Back to it with fresh eyes.",
    ],
    custom: [
      "Break done! Taking care of yourself is part of good work.",
      "Nice job keeping your healthy habit going.",
      "Well done. Small healthy breaks add up over the day.",
      "Break complete. You're building a great routine.",
      "Great job pausing for yourself. Back to it, refreshed.",
    ],
  },
  vi: {
    water: [
      "Uống nước tốt lắm! Cơ thể bạn cảm ơn bạn đó.",
      "Xong một ly nước. Cơ thể tươi tắn, đầu óc minh mẫn.",
      "Làm tốt lắm! Từng ngụm nhỏ sẽ thành thói quen lớn.",
      "Hoàn thành giờ uống nước. Bạn đang chăm sóc bản thân rất tốt.",
      "Thêm một ly nữa rồi. Cứ giữ nhịp đều như vậy nhé.",
    ],
    stand: [
      "Đứng dậy vận động rồi! Một chút giãn cơ giúp bạn thêm năng lượng.",
      "Giờ đứng dậy tuyệt vời. Lưng và vai của bạn sẽ dễ chịu hơn.",
      "Xong giờ đứng dậy. Quay lại làm việc với năng lượng mới nhé.",
      "Tốt lắm! Vài phút đứng dậy tạo nên khác biệt thật sự.",
      "Bạn đã đứng dậy đúng lúc. Làm tốt lắm!",
    ],
    eyes: [
      "Mắt đã được nghỉ ngơi! Nhìn xa một chút giúp mắt thư giãn.",
      "Giờ nghỉ màn hình tuyệt vời. Đôi mắt sẵn sàng cho việc tiếp theo.",
      "Xong giờ nhìn xa. Nghỉ ngắn giúp bạn tập trung tốt hơn.",
      "Bạn đã cho mắt nghỉ ngơi. Nghỉ nhỏ, thoải mái lớn.",
      "Hoàn thành giờ nghỉ màn hình. Quay lại với đôi mắt tươi mới nhé.",
    ],
    custom: [
      "Xong giờ nghỉ! Chăm sóc bản thân cũng là một phần của làm việc tốt.",
      "Làm tốt lắm, bạn đang giữ thói quen lành mạnh.",
      "Tuyệt vời. Những giờ nghỉ nhỏ cộng lại thành điều lớn.",
      "Hoàn thành giờ nghỉ. Bạn đang xây dựng một thói quen tuyệt vời.",
      "Cảm ơn bạn đã dành thời gian cho bản thân. Quay lại làm việc thật sảng khoái nhé.",
    ],
  },
};

// BR-10: built-in cheer-up notes for water milestones (used when there is no AI note and no user message).
// One per milestone per language. Approved by Evelyn on 2026-12-11.
export const MILESTONE_NOTES: Record<Lang, Record<MilestoneId, string>> = {
  en: {
    quarter: "A quarter of today's water goal done. Great start!",
    third: "One third of your water goal reached. Keep it flowing!",
    half: "Halfway to your water goal. You're doing great!",
    goal: "Water goal reached! Well done looking after yourself today.",
  },
  vi: {
    quarter: "Đã xong một phần tư mục tiêu uống nước hôm nay. Khởi đầu tuyệt vời!",
    third: "Đã đạt một phần ba mục tiêu uống nước. Cứ tiếp tục nhé!",
    half: "Đã được một nửa mục tiêu uống nước. Bạn làm rất tốt!",
    goal: "Hoàn thành mục tiêu uống nước! Hôm nay bạn đã chăm sóc bản thân rất tốt.",
  },
};

// BR-44: gentler built-in notes, used when today's latest mood is 1 or 2.
// Drafted by Claude, 5 per language. Approved by Evelyn on 2026-12-11.
export const GENTLE_NOTES: Record<Lang, string[]> = {
  en: [
    "Thanks for taking a break. Be gentle with yourself today.",
    "A small pause counts. You're doing better than you think.",
    "One step at a time. Take it easy for the next few minutes.",
    "Rest is part of the work. Breathe slowly and go at your own pace.",
    "Hard days happen. This little break was a kind thing to do for yourself.",
  ],
  vi: [
    "Cảm ơn bạn đã nghỉ một chút. Hôm nay hãy nhẹ nhàng với bản thân nhé.",
    "Một khoảng nghỉ nhỏ cũng đáng giá. Bạn đang làm tốt hơn bạn nghĩ.",
    "Từng bước một thôi. Vài phút tới cứ thong thả nhé.",
    "Nghỉ ngơi cũng là một phần của công việc. Hít thở chậm và đi theo nhịp của bạn.",
    "Ngày khó khăn rồi sẽ qua. Giờ nghỉ nhỏ này là điều tử tế bạn dành cho mình.",
  ],
};

export function pickGentle(lang: Lang, random: () => number): string {
  const list = GENTLE_NOTES[lang];
  return list[Math.min(list.length - 1, Math.floor(random() * list.length))];
}

// RU-12: a fallback note for that reminder type.
export function pickFallback(kind: ReminderKind, lang: Lang, random: () => number): string {
  const list = FALLBACK_NOTES[lang][kind];
  return list[Math.min(list.length - 1, Math.floor(random() * list.length))];
}

// F16 / RU-41: built-in cheer-up notes after a task is finished. Approved by Evelyn in BRD v0.7.
export const TASK_NOTES: Record<Lang, string[]> = {
  en: [
    "Task done! Nice work. Take a breath and enjoy the win.",
    "One more off your list. Small steps add up.",
    "Well done! A quick stretch before the next one?",
    "Finished! You stayed with it, and it shows.",
    "Great job closing that out. Keep the steady pace.",
  ],
  vi: [
    "Xong việc rồi! Làm tốt lắm. Hít thở sâu và tận hưởng nhé.",
    "Thêm một việc hoàn thành. Từng bước nhỏ sẽ thành chuyện lớn.",
    "Giỏi lắm! Vươn vai một chút trước việc tiếp theo nhé?",
    "Hoàn thành rồi! Bạn đã kiên trì và kết quả thật rõ ràng.",
    "Tuyệt vời! Cứ giữ nhịp độ đều đặn như vậy nhé.",
  ],
};

export function pickTaskNote(lang: Lang, random: () => number): string {
  const list = TASK_NOTES[lang];
  return list[Math.min(list.length - 1, Math.floor(random() * list.length))];
}
