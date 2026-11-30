// Mandarin from zero — one lesson a day.
//  Day 1  hear the four tones (sound only, many syllables)
//  Day 2  hear tone pairs (two-syllable words)
//  Day 3+ six high-frequency spoken words a day, chosen so a real sentence is possible
//         from day 3, each day ending with a sentence built only from known words.
// Word: [hanzi, pinyin, english, hint?]   Sentence: [hanzi, pinyin, english, [words]]
(() => {
  // Single syllables used as tone stimuli (spoken, not taught as vocabulary).
  const TONES = {
    1: [['妈', 'mā'], ['八', 'bā'], ['一', 'yī'], ['三', 'sān'], ['书', 'shū'], ['天', 'tiān'], ['喝', 'hē'], ['他', 'tā']],
    2: [['麻', 'má'], ['人', 'rén'], ['来', 'lái'], ['茶', 'chá'], ['十', 'shí'], ['学', 'xué'], ['谁', 'shéi'], ['白', 'bái']],
    3: [['马', 'mǎ'], ['我', 'wǒ'], ['你', 'nǐ'], ['好', 'hǎo'], ['五', 'wǔ'], ['小', 'xiǎo'], ['水', 'shuǐ'], ['买', 'mǎi']],
    4: [['骂', 'mà'], ['是', 'shì'], ['不', 'bù'], ['去', 'qù'], ['四', 'sì'], ['大', 'dà'], ['看', 'kàn'], ['爸', 'bà']],
  };
  // Two-syllable words with clean tones (no 3-3 sandhi, no neutral tone).
  const PAIRS = [
    ['今天', 'jīntiān', '11'], ['咖啡', 'kāfēi', '11'], ['中国', 'Zhōngguó', '12'], ['喝水', 'hē shuǐ', '13'], ['吃饭', 'chī fàn', '14'],
    ['明天', 'míngtiān', '21'], ['回家', 'huí jiā', '21'], ['学习', 'xuéxí', '22'], ['没有', 'méiyǒu', '23'], ['学校', 'xuéxiào', '24'],
    ['老师', 'lǎoshī', '31'], ['北京', 'Běijīng', '31'], ['小时', 'xiǎoshí', '32'], ['可能', 'kěnéng', '32'], ['早饭', 'zǎofàn', '34'],
    ['好看', 'hǎokàn', '34'], ['上班', 'shàngbān', '41'], ['汽车', 'qìchē', '41'], ['大学', 'dàxué', '42'], ['面条', 'miàntiáo', '42'],
    ['下雨', 'xià yǔ', '43'], ['电脑', 'diànnǎo', '43'], ['再见', 'zàijiàn', '44'], ['电视', 'diànshì', '44'],
  ];

  const WORDS = [
    [['你', 'nǐ', 'you', '亻 person · 尔'], ['我', 'wǒ', 'I, me'], ['好', 'hǎo', 'good', '女 woman · 子 child'], ['你好', 'nǐ hǎo', 'hello'],
      ['谢谢', 'xièxie', 'thank you', '讠 speech · 射'], ['吗', 'ma', '? (yes/no question)', '口 mouth · 马 mǎ'],
      ['你好吗？', 'nǐ hǎo ma?', 'How are you?', ['你', '好', '吗']]],
    [['是', 'shì', 'to be'], ['不', 'bù', 'not'], ['很', 'hěn', 'very'], ['他', 'tā', 'he', '亻 person · 也'], ['她', 'tā', 'she', '女 woman · 也'],
      ['再见', 'zàijiàn', 'goodbye'],
      ['我很好，谢谢。', 'wǒ hěn hǎo, xièxie.', "I'm good, thanks.", ['我', '很', '好', '谢谢']]],
    [['叫', 'jiào', 'to be called', '口 mouth · 丩'], ['什么', 'shénme', 'what'], ['名字', 'míngzi', 'name'], ['呢', 'ne', 'and you?', '口 mouth · 尼 ní'],
      ['中国', 'Zhōngguó', 'China', '中 middle · 国 country'], ['人', 'rén', 'person'],
      ['你叫什么名字？', 'nǐ jiào shénme míngzi?', 'What is your name?', ['你', '叫', '什么', '名字']]],
    [['有', 'yǒu', 'to have'], ['没有', 'méiyǒu', 'to not have'], ['要', 'yào', 'to want'], ['想', 'xiǎng', 'would like', '相 · 心 heart'],
      ['这', 'zhè', 'this'], ['那', 'nà', 'that'],
      ['你要什么？', 'nǐ yào shénme?', 'What do you want?', ['你', '要', '什么']]],
    [['一', 'yī', 'one'], ['二', 'èr', 'two'], ['三', 'sān', 'three'], ['四', 'sì', 'four'], ['五', 'wǔ', 'five'], ['个', 'gè', '(measure word)'],
      ['我要三个。', 'wǒ yào sān ge.', 'I want three.', ['我', '要', '三', '个']]],
    [['六', 'liù', 'six'], ['七', 'qī', 'seven'], ['八', 'bā', 'eight'], ['九', 'jiǔ', 'nine'], ['十', 'shí', 'ten'], ['块', 'kuài', 'yuan (money)'],
      ['我有十块。', 'wǒ yǒu shí kuài.', 'I have ten yuan.', ['我', '有', '十', '块']]],
    [['多少', 'duōshao', 'how much'], ['钱', 'qián', 'money', '钅 metal · 戋'], ['买', 'mǎi', 'to buy'], ['东西', 'dōngxi', 'thing'],
      ['贵', 'guì', 'expensive'], ['太', 'tài', 'too'],
      ['这个多少钱？', 'zhège duōshao qián?', 'How much is this?', ['这', '个', '多少', '钱']]],
    [['爸爸', 'bàba', 'dad', '父 father · 巴 bā'], ['妈妈', 'māma', 'mom', '女 woman · 马 mǎ'], ['朋友', 'péngyou', 'friend'],
      ['老师', 'lǎoshī', 'teacher'], ['学生', 'xuésheng', 'student'], ['的', 'de', "'s"],
      ['他是我的朋友。', 'tā shì wǒ de péngyou.', 'He is my friend.', ['他', '是', '我', '的', '朋友']]],
    [['吃', 'chī', 'to eat', '口 mouth · 乞'], ['喝', 'hē', 'to drink', '口 mouth · 曷'], ['水', 'shuǐ', 'water'],
      ['茶', 'chá', 'tea', '艹 grass · 人 · 木 tree'], ['饭', 'fàn', 'meal, rice', '饣 food · 反 fǎn'], ['咖啡', 'kāfēi', 'coffee'],
      ['你想喝什么？', 'nǐ xiǎng hē shénme?', 'What would you like to drink?', ['你', '想', '喝', '什么']]],
    [['去', 'qù', 'to go'], ['在', 'zài', 'to be at'], ['哪儿', 'nǎr', 'where'], ['家', 'jiā', 'home', '宀 roof · 豕 pig'],
      ['学校', 'xuéxiào', 'school'], ['这儿', 'zhèr', 'here'],
      ['你去哪儿？', 'nǐ qù nǎr?', 'Where are you going?', ['你', '去', '哪儿']]],
    [['今天', 'jīntiān', 'today'], ['明天', 'míngtiān', 'tomorrow', '日 sun · 月 moon'], ['昨天', 'zuótiān', 'yesterday'],
      ['现在', 'xiànzài', 'now'], ['几', 'jǐ', 'how many'], ['点', 'diǎn', "o'clock"],
      ['现在几点？', 'xiànzài jǐ diǎn?', 'What time is it?', ['现在', '几', '点']]],
    [['喜欢', 'xǐhuan', 'to like'], ['知道', 'zhīdào', 'to know'], ['会', 'huì', 'can'], ['说', 'shuō', 'to speak', '讠 speech · 兑'],
      ['中文', 'Zhōngwén', 'Chinese'], ['也', 'yě', 'also'],
      ['你会说中文吗？', 'nǐ huì shuō Zhōngwén ma?', 'Can you speak Chinese?', ['你', '会', '说', '中文', '吗']]],
    [['我们', 'wǒmen', 'we', '们: 亻 person · 门 mén'], ['你们', 'nǐmen', 'you (all)'], ['他们', 'tāmen', 'they'],
      ['谁', 'shéi', 'who'], ['都', 'dōu', 'all'], ['来', 'lái', 'to come'],
      ['他们都是学生。', 'tāmen dōu shì xuésheng.', 'They are all students.', ['他们', '都', '是', '学生']]],
    [['能', 'néng', 'can, able'], ['可以', 'kěyǐ', 'may'], ['看', 'kàn', 'to look, watch', '手 hand · 目 eye'],
      ['听', 'tīng', 'to listen', '口 mouth · 斤'], ['书', 'shū', 'book'], ['电影', 'diànyǐng', 'movie'],
      ['我们去看电影。', 'wǒmen qù kàn diànyǐng.', "Let's go see a movie.", ['我们', '去', '看', '电影']]],
    [['大', 'dà', 'big'], ['小', 'xiǎo', 'small'], ['多', 'duō', 'many'], ['少', 'shǎo', 'few'], ['对', 'duì', 'right, correct'],
      ['对不起', 'duìbuqǐ', 'sorry'],
      ['你家大吗？', 'nǐ jiā dà ma?', 'Is your home big?', ['你', '家', '大', '吗']]],
    [['请', 'qǐng', 'please', '讠 speech · 青 qīng'], ['等', 'děng', 'to wait'], ['一下', 'yíxià', 'a moment'],
      ['没关系', 'méi guānxi', "it's okay"], ['不客气', 'bú kèqi', "you're welcome"], ['欢迎', 'huānyíng', 'welcome'],
      ['请等一下。', 'qǐng děng yíxià.', 'Please wait a moment.', ['请', '等', '一下']]],
    [['工作', 'gōngzuò', 'work'], ['忙', 'máng', 'busy', '忄 heart · 亡'], ['累', 'lèi', 'tired'], ['时间', 'shíjiān', 'time'],
      ['没', 'méi', 'not (have)'], ['还', 'hái', 'still'],
      ['我今天很忙。', 'wǒ jīntiān hěn máng.', "I'm busy today.", ['我', '今天', '很', '忙']]],
    [['天气', 'tiānqì', 'weather'], ['热', 'rè', 'hot', '灬 fire'], ['冷', 'lěng', 'cold', '冫 ice · 令'],
      ['怎么样', 'zěnmeyàng', 'how is it?'], ['觉得', 'juéde', 'to feel, think'], ['高兴', 'gāoxìng', 'happy'],
      ['今天天气怎么样？', 'jīntiān tiānqì zěnmeyàng?', "How's the weather today?", ['今天', '天气', '怎么样']]],
    [['回', 'huí', 'to return'], ['走', 'zǒu', 'to walk, leave'], ['坐', 'zuò', 'to sit, take', '人 人 on 土 ground'],
      ['车', 'chē', 'car'], ['飞机', 'fēijī', 'plane'], ['路', 'lù', 'road'],
      ['我坐车回家。', 'wǒ zuò chē huí jiā.', 'I take the car home.', ['我', '坐', '车', '回', '家']]],
    [['认识', 'rènshi', 'to know (someone)'], ['爱', 'ài', 'to love'], ['和', 'hé', 'and'], ['一起', 'yìqǐ', 'together'],
      ['吧', 'ba', "let's …"], ['好的', 'hǎo de', 'okay'],
      ['我们一起去吧。', 'wǒmen yìqǐ qù ba.', "Let's go together.", ['我们', '一起', '去', '吧']]],
  ];

  const course = [
    { kind: 'tones', items: [1, 2, 3, 4].map((t) => ({ id: 't' + t, kind: 'tone', tone: t, hz: TONES[t][0][0], py: TONES[t].slice(0, 3).map((x) => x[1]).join(' · ') })) },
    { kind: 'pairs', items: [['中国', 'Zhōngguó', '12', 'China'], ['老师', 'lǎoshī', '31', 'teacher'], ['学校', 'xuéxiào', '24', 'school'], ['再见', 'zàijiàn', '44', 'goodbye']]
      .map(([hz, py, p, en]) => ({ id: 'tp:' + hz, kind: 'pair', pattern: p, hz, py, en })) },
    // after every 5 word lessons: a test day over everything learned so far
    ...WORDS.flatMap((items, i) => [{
      kind: 'words',
      items: items.map(([hz, py, en, x]) => Array.isArray(x)
        ? { id: 's:' + hz, kind: 'sentence', hz, py, en, words: x }
        : { id: hz, kind: 'word', hz, py, en, hint: x || null }),
    }, ...((i + 1) % 5 === 0 ? [{ kind: 'test', items: [] }] : [])]),
  ];
  course.forEach((l, n) => l.items.forEach((i) => { i.lesson = n; }));
  window.MIFTAH = { course, TONES, PAIRS };
})();
