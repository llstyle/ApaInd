// Картинка предмета по его названию (как в backend/data/subjects.json).
// Файлы лежат в public/subject-images/svg-light — светлые версии под тему сайта.
const IMAGES = {
  "Линейная алгебра и аналитическая геометрия": "linear-algebra.svg",
  "Математический анализ 1": "calculus-1.svg",
  "Основы программирования": "programming-basics.svg",
  "Техники программирования": "programming-techniques.svg",
  "Этика и безопасность жизнедеятельности": "safety-ethics.svg",
  "Иностранный язык, часть 1": "language-1.svg",
  "Математический анализ 2": "calculus-2.svg",
  "Структуры данных и алгоритмы": "data-structures.svg",
  "Дискретная математика, теория вероятностей и статистика": "discrete-math.svg",
  "Компьютерные сети": "computer-networks.svg",
  "Иностранный язык, часть 2": "language-2.svg",
  "Специальный курс высшей математики": "special-math.svg",
  "Анализ и проектирование алгоритмов": "algorithm-analysis.svg",
  "Объектно-ориентированное программирование": "oop.svg",
  "Философия (инженерное / критическое мышление)": "philosophy.svg",
  "Иностранный язык, часть 3": "language-3.svg",
};

export function subjectImage(name) {
  const file = IMAGES[name];
  return file ? `/subject-images/svg-light/${file}` : null;
}
