// यहाँ अपने वीडियो और PDF जोड़ें। हर entry के बाद comma लगाएँ।

export const VIDEOS = [
  { cls: 10, subject: 'English', chapter: 'Chapter - 1', title: 'English Chapter - 1', url: 'https://youtu.be/EY9jH9kbL6A' },
  { cls: 10, subject: 'English', chapter: 'Chapter - 2', title: 'English Chapter - 2', url: 'https://youtu.be/RSN0vxl6eUw' },
  { cls: 10, subject: 'English', chapter: 'Chapter - 3', title: 'English Chapter - 3 – Part 1', url: 'https://youtu.be/knOd9-K9gaA' },
  { cls: 10, subject: 'English', chapter: 'Chapter - 3', title: 'English Chapter - 3 – Part 2', url: 'https://youtu.be/11m-hQX5b5I' },
  { cls: 10, subject: 'English', chapter: 'Chapter - 4', title: 'English Chapter - 4', url: 'https://youtu.be/4VXasnW7G7c' },
  { cls: 10, subject: 'English', chapter: 'Supplementary Chapter - 1', title: 'Supplementary Reader Chapter - 1', url: 'https://youtu.be/cXtYZrO8yzw' },
  { cls: 10, subject: 'Hindi', chapter: 'गद्य Chapter - 1', title: 'हिंदी गद्य Chapter - 1', url: 'https://youtu.be/emt_afqkNNU' },
  { cls: 10, subject: 'Hindi', chapter: 'गद्य Chapter - 2', title: 'हिंदी गद्य Chapter - 2', url: 'https://youtu.be/9_u1rAdb2Tk' },
  { cls: 10, subject: 'Hindi', chapter: 'गद्य Chapter - 3', title: 'हिंदी गद्य Chapter - 3', url: 'https://youtu.be/VnH6gS_LSmE' },
  { cls: 10, subject: 'Hindi', chapter: 'गद्य Chapter - 4', title: 'हिंदी गद्य Chapter - 4', url: 'https://youtu.be/I3tbiHWfWNc' },
  { cls: 10, subject: 'Hindi', chapter: 'गद्य Chapter - 5', title: 'हिंदी गद्य Chapter - 5', url: 'https://youtu.be/_zDVljvnaQ8' },
  { cls: 10, subject: 'Hindi', chapter: 'गद्य Chapter - 6', title: 'हिंदी गद्य Chapter - 6', url: 'https://youtu.be/_ZAKitIlbH8' },
  { cls: 10, subject: 'Hindi', chapter: 'गद्य Chapter - 7', title: 'हिंदी गद्य Chapter - 7', url: 'https://youtu.be/TSDzdi0npQE' },
  { cls: 10, subject: 'Hindi', chapter: 'काव्य Chapter - 8', title: 'हिंदी काव्य Chapter - 8', url: 'https://youtu.be/_TqeRKwh56w' },
  { cls: 10, subject: 'Hindi', chapter: 'काव्य Chapter - 9', title: 'हिंदी काव्य Chapter - 9', url: 'https://youtu.be/cHRgbDLcrus' },
  { cls: 10, subject: 'Hindi', chapter: 'काव्य Chapter - 10', title: 'हिंदी काव्य Chapter - 10', url: 'https://youtu.be/gnGrxPC0Lp4' },
  { cls: 10, subject: 'Hindi', chapter: 'काव्य Chapter - 11', title: 'हिंदी काव्य Chapter - 11', url: 'https://youtu.be/1CUCcjc-mYQ' },
  { cls: 10, subject: 'Hindi', chapter: 'काव्य Chapter - 12', title: 'हिंदी काव्य Chapter - 12', url: 'https://youtu.be/X8z_GK68B3Y' },
  { cls: 10, subject: 'Hindi', chapter: 'काव्य Chapter - 13', title: 'हिंदी काव्य Chapter - 13', url: 'https://youtu.be/C8V97frGlYU' },
  { cls: 10, subject: 'Science', chapter: 'Chapter - 1', title: 'Science Chapter - 1', url: 'https://youtu.be/KDZ4eRtwX3Y' },
  { cls: 10, subject: 'Science', chapter: 'Chapter - 2', title: 'Science Chapter - 2', url: 'https://youtu.be/Rg5dQaylSn4' },
  { cls: 10, subject: 'Science', chapter: 'Chapter - 3', title: 'Science Chapter - 3', url: 'https://youtu.be/g-n9lv5AJ2A' },
  { cls: 10, subject: 'Science', chapter: 'Chapter - 4', title: 'Science Chapter - 4', url: 'https://youtu.be/uG0Cwd13Y9U' },
  { cls: 10, subject: 'Social Science', chapter: 'History Chapter - 1', title: 'History Chapter - 1 – Part 1', url: 'https://youtu.be/TAlBR813nK8' },
  { cls: 10, subject: 'Social Science', chapter: 'History Chapter - 1', title: 'History Chapter - 1 – Part 2', url: 'https://youtu.be/8MUN8z5xZPE' },
  { cls: 10, subject: 'Social Science', chapter: 'History Chapter - 1', title: 'History Chapter - 1 – Part 3', url: 'https://youtu.be/DErEvXM7Vw4' },
  { cls: 10, subject: 'Social Science', chapter: 'History Chapter - 2', title: 'History Chapter - 2 – Part 1', url: 'https://youtu.be/XSICaDznOvA' },
  // { cls: 10, subject: 'Maths', chapter: 'वास्तविक संख्याएँ', title: 'Lecture 1', url: 'https://youtu.be/VIDEO_ID' },
];

// PDF फ़ाइल GitHub के public/pdfs फ़ोल्डर में डालें। type: 'Notes' या 'Book'
export const MATERIALS = [
  // { cls: 10, subject: 'Maths', chapter: 'वास्तविक संख्याएँ', title: 'Chapter 1 Notes', type: 'Notes', file: '/pdfs/maths-ch1.pdf' },
];

export const CLASSES = [9, 10, 11, 12];
const JUNIOR = ['Hindi', 'English', 'Maths', 'Science', 'Social Science', 'Sanskrit', 'Drawing'];
const SENIOR = ['Hindi', 'English', 'Maths', 'Physics', 'Chemistry', 'Biology'];
export const subjectsFor = c => (c > 10 ? SENIOR : JUNIOR);
export const ALL_SUBJECTS = [...new Set([...JUNIOR, ...SENIOR])];
