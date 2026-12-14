/** Коротка «stat-плитка» для головної */
export type UniversityStat = {
  value: string;
  label: string;
};

/** Спільна інформація про університет (головна сторінка) */
export type UniversityInfo = {
  fullName: string;
  shortName: string;
  englishName: string;
  status: string;
  foundedYear: number;
  /** Короткий вступ для абітурієнтів (без ланцюжка перейменувань) */
  intro: string;
  history: string;
  location: string;
  leadership: string;
  achievements: string;
  strategy: string;
  international: string;
  stats: UniversityStat[];
};

/** Контакти факультету */
export type FacultyContacts = {
  address: string;
  phones: string[];
  email: string;
  social: { label: string; href: string }[];
};

/** Опис факультету */
export type FacultyInfo = {
  /** URL-slug, збігається з назвою папки */
  slug: string;
  name: string;
  shortName: string;
  /** Короткий опис для списків / мега-меню */
  description: string;
  dean: string;
  foundedNote: string;
  scale: string;
  alumni: string;
  researchAreas: string;
  facilities: string;
  mobility: string;
  contacts: FacultyContacts;
  applicantLinks: { label: string; href: string }[];
};

/** Секції освітньої програми */
export type ProgramSections = {
  overview: string;
  advantages: string;
  career: string;
  curriculum: string;
};

/** Освітня програма (те, що раніше називалось спеціальністю) */
export type Program = {
  id: string;
  /** Код (F2, F3, F5, F6, F7, C1, …) */
  code: string;
  name: string;
  /** Якір секції на сторінці кафедри (#f5, #digital-economy, …) */
  anchor: string;
  /** Якщо відрізняється від назви (напр. спеціальність «Економіка» + ОП) */
  specialtyTitle?: string;
  qualification?: string;
  guarantor?: string;
  shortDescription: string;
  sections: ProgramSections;
};

/** Кафедра факультету */
export type Department = {
  id: string;
  name: string;
  /** Загальний опис кафедри; може бути [ПЛЕЙСХОЛДЕР] */
  description: string;
  programs: Program[];
};

/** Відповідь на питання опитувальника */
export type QuizAnswer = {
  text: string;
  /** ID наступного вузла (питання або результат); генерується автоматично */
  nextId: string;
  /**
   * Назва гілки, яку відкриває ця відповідь (для навігації/групування в адмінці).
   * Задає адмін при першому розгалуженні — не парситься з id.
   */
  branchLabel?: string;
};

/** Вузол-питання */
export type QuizQuestionNode = {
  type: "question";
  id: string;
  text: string;
  answers: QuizAnswer[];
};

/** Вузол-результат */
export type QuizResultNode = {
  type: "result";
  id: string;
  /** 1–2 ID програм */
  programIds: [string] | [string, string];
  explanation: string;
};

export type QuizNode = QuizQuestionNode | QuizResultNode;

/** Дерево опитувальника */
export type QuizTree = {
  startId: string;
  nodes: Record<string, QuizNode>;
};

/** Повністю завантажений факультет */
export type Faculty = {
  info: FacultyInfo;
  departments: Department[];
  quiz: QuizTree;
};

/** Програма з прив'язкою до кафедри */
export type ProgramRef = {
  department: Department;
  program: Program;
};

/** Крок шляху відповідей для аналітики */
export type AnswerPathStep = {
  questionId: string;
  answerIndex: number;
  answerText: string;
};
