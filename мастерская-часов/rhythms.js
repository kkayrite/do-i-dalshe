/* Данные курса отделены от игровой логики: сюда добавляются главы и задания. */
window.COURSE = {
  chapters: [{ id: "rhythm-meter", title: "Ритм. Метр", unlocks: ["duration", "tempo"] }],
  difficulties: {
    light: { label: "Лайт", visiblePattern: true, visiblePulse: true, tolerance: 0.30 },
    medium: { label: "Медиум", visiblePattern: false, visiblePulse: true, tolerance: 0.24 },
    hard: { label: "Хард", visiblePattern: false, visiblePulse: false, tolerance: 0.20 }
  },
  exercises: {
    "rhythm-meter": [
      { id: "two-quarters", meter: "2/4", bpm: 92, taps: [0, 1], pattern: ["♩", "♩"], name: "Две четверти" },
      { id: "quarters-rest", meter: "2/4", bpm: 92, taps: [0], pattern: ["♩", "𝄽"], name: "Четверть и пауза" },
      { id: "eighths-quarter", meter: "2/4", bpm: 92, taps: [0, .5, 1], pattern: ["♪", "♪", "♩"], name: "Две восьмых и четверть" }
    ]
  }
};
