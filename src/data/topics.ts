import type { Topic, TopicId } from '../types';

export const TOPICS: Topic[] = [
  {
    id: 'pronouns',
    order: 1,
    title: 'Местоимения',
    subtitle: 'Слова-заместители',
    description: 'Указывают на предмет, но не называют его и помогают убрать повторы в тексте.',
    icon: 'chat',
    tone: 'peach',
    rule: {
      ruleTitle: 'Что такое местоимение?',
      summary:
        'Местоимение указывает на предмет, признак или количество, но не называет их. Оно помогает не повторять одно и то же слово.',
      exampleLines: [
        [{ text: 'Маша пришла из школы.' }],
        [{ text: 'Она', accent: true }, { text: ' сделала уроки.' }],
      ],
      exampleNote: '«Она» указывает на Машу: повтор исчез, а смысл сохранился.',
      remember: 'Местоимение указывает на предмет, но не называет его.',
      pictureCaption: '«Она» заменяет слово «Маша».',
    },
  },
  {
    id: 'personal',
    order: 2,
    title: 'Личные местоимения',
    subtitle: 'Я, ты, он, она...',
    description: 'Девять местоимений, которые указывают на участников разговора.',
    icon: 'person',
    tone: 'sky',
    rule: {
      ruleTitle: 'Личные местоимения',
      summary:
        'Личные местоимения указывают на участников разговора: я, ты, он, она, оно, мы, вы, они. Они изменяются по лицам, числам и падежам.',
      exampleLines: [
        [
          { text: 'Я', accent: true },
          { text: ' читаю, ' },
          { text: 'ты', accent: true },
          { text: ' слушаешь, ' },
          { text: 'он', accent: true },
          { text: ' отвечает.' },
        ],
      ],
      exampleNote: 'Я, ты, он: личные местоимения. Они указывают на того, кто говорит, слушает или о ком говорят.',
      remember: 'После предлогов у местоимений 3-го лица появляется «н»: у него, к ней, с ними.',
      pictureCaption: 'Девять личных местоимений: я, ты, он, она, оно, мы, вы, они.',
    },
  },
  {
    id: 'nouns',
    order: 3,
    title: 'Имена существительные',
    subtitle: 'Кто? Что? Какого рода?',
    description: 'Называют людей, животных, предметы и явления. Отвечают на вопросы «кто?» или «что?».',
    icon: 'shapes',
    tone: 'lemon',
    rule: {
      ruleTitle: 'Имя существительное',
      summary:
        'Имя существительное отвечает на вопросы «кто?» или «что?» и называет людей, животных, предметы, явления природы и чувства.',
      exampleLines: [
        [{ text: 'Кошка', accent: true }, { text: ' мурлычет на окне.' }],
        [{ text: 'Книга', accent: true }, { text: ' лежит на столе.' }],
      ],
      exampleNote: 'Кошка отвечает на вопрос «кто?», а книга на вопрос «что?».',
      remember:
        'Одушевлённое существительное отвечает на вопрос «кто?», неодушевлённое на вопрос «что?». Род и склонение определяем по начальной форме.',
      pictureCaption: 'Кошка: кто? Книга: что?',
    },
  },
  {
    id: 'cases',
    order: 4,
    title: 'Падежи',
    subtitle: 'Шесть вопросов к слову',
    description: 'Помогают понять роль существительного в предложении и правильно связать слова.',
    icon: 'compass',
    tone: 'mint',
    rule: {
      ruleTitle: 'Шесть падежей',
      summary:
        'Падеж показывает роль существительного в предложении. В русском языке шесть падежей, и каждый отвечает на свои вопросы.',
      exampleLines: [[{ text: 'Я читаю ' }, { text: 'книгу.', accent: true }]],
      exampleNote: 'Читаю (что?) книгу. Вопрос «что?» и слово-помощник «вижу» подсказывают винительный падеж.',
      remember:
        'И.п.: кто? что? · Р.п.: кого? чего? · Д.п.: кому? чему? · В.п.: кого? что? · Т.п.: кем? чем? · П.п.: о ком? о чём?',
      pictureCaption: 'Шесть падежей на одном колесе.',
    },
  },
];

export const TOPIC_BY_ID: Record<TopicId, Topic> = TOPICS.reduce(
  (acc, topic) => {
    acc[topic.id] = topic;
    return acc;
  },
  {} as Record<TopicId, Topic>,
);

export const TOPIC_IDS = TOPICS.map((topic) => topic.id);

export const LEVEL_META: Record<
  1 | 2 | 3,
  { title: string; shortTitle: string; icon: 'spark' | 'target' | 'trophy' }
> = {
  1: { title: 'Разминка', shortTitle: 'Разминка', icon: 'spark' },
  2: { title: 'Тренировка', shortTitle: 'Тренировка', icon: 'target' },
  3: { title: 'Испытание', shortTitle: 'Испытание', icon: 'trophy' },
};

/** В каждом раунде ровно 10 заданий: 2 разминки, 4 тренировки и 4 испытания. */
export const ROUND_PLAN: Array<1 | 2 | 3> = [1, 2, 2, 1, 2, 3, 2, 3, 3, 3];
export const ROUND_SIZE = ROUND_PLAN.length;
export const XP_FIRST_TRY = 10;
export const XP_AFTER_HELP = 5;
export const XP_ROUND_BONUS = 20;
export const PASS_FIRST_TRY = 6;
export const DAILY_GOAL = 50;

export function starsForFirstTry(firstTry: number): number {
  if (firstTry >= 9) return 3;
  if (firstTry >= 7) return 2;
  if (firstTry >= PASS_FIRST_TRY) return 1;
  return 0;
}
