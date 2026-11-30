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



  // One short dialogue per word lesson, built from known words (tap any word for its meaning).
  // Line: [speaker, 'space separated words', english]. q: [question, right answer, wrong, wrong].
  // x: words not taught yet, with [pinyin, english].
  const DIALOGUES = [
    { lines: [['A', '你好 ！', 'Hello!'], ['B', '你好 ！ 你好 吗 ？', 'Hello! How are you?'], ['A', '好 ， 谢谢 ！', 'Good, thanks!']],
      q: [['How is A?', 'Good, thanks', 'Not well', 'Tired'], ['What does B ask?', 'How are you?', 'What is your name?', 'Where are you going?']] },
    { lines: [['A', '你好 吗 ？', 'How are you?'], ['B', '我 很 好 ， 谢谢 。 她 好 吗 ？', "I'm well, thanks. How is she?"], ['A', '她 不 好 。', "She's not well."], ['B', '再见 ！', 'Goodbye!'], ['A', '再见 ！', 'Goodbye!']],
      q: [['How is B?', 'Well', 'Not well', 'Busy'], ['How is she?', 'Not well', 'Very well', 'Happy']] },
    { lines: [['A', '你好 ！ 你 叫 什么 名字 ？', "Hi! What's your name?"], ['B', '我 叫 李明 。 你 呢 ？', "I'm Li Ming. And you?"], ['A', '我 叫 马克 。', "I'm Mark."], ['B', '你 是 中国 人 吗 ？', 'Are you Chinese?'], ['A', '不 是 。 你 呢 ？', 'No. And you?'], ['B', '我 是 中国 人 。', "I'm Chinese."]],
      x: { 李明: ['Lǐ Míng', 'Li Ming (a name)'], 马克: ['Mǎkè', 'Mark'] },
      q: [["What is B's name?", 'Li Ming', 'Mark', 'Wang'], ['Who is Chinese?', 'Li Ming', 'Mark', 'Both']] },
    { lines: [['A', '你 要 什么 ？', 'What do you want?'], ['B', '我 要 茶 。 你 呢 ？', 'I want tea. And you?'], ['A', '我 不 要 茶 ， 我 想 要 水 。', "I don't want tea, I'd like water."], ['B', '我 没有 水 。', "I don't have water."]],
      x: { 茶: ['chá', 'tea'], 水: ['shuǐ', 'water'] },
      q: [['What does B want?', 'Tea', 'Water', 'Nothing'], ["What doesn't B have?", 'Water', 'Tea', 'Money']] },
    { lines: [['A', '你 要 几 个 ？', 'How many do you want?'], ['B', '我 要 三 个 。', 'I want three.'], ['A', '三 个 ？', 'Three?'], ['B', '不 是 ， 四 个 ！', 'No, four!']],
      x: { 几: ['jǐ', 'how many'] },
      q: [['How many does B want in the end?', 'Four', 'Three', 'Five'], ['What did A hear first?', 'Three', 'Two', 'Four']] },
    { lines: [['A', '你 有 钱 吗 ？', 'Do you have money?'], ['B', '我 有 十 块 。 你 呢 ？', 'I have ten yuan. And you?'], ['A', '我 有 八 块 。', 'I have eight yuan.'], ['B', '我们 有 十八 块 ！', 'We have eighteen yuan!']],
      x: { 十八: ['shíbā', 'eighteen'], 钱: ['qián', 'money'], 我们: ['wǒmen', 'we'] },
      q: [['How much does B have?', '10 yuan', '8 yuan', '18 yuan'], ['How much do they have together?', '18 yuan', '10 yuan', '2 yuan']] },
    { lines: [['A', '这 个 多少 钱 ？', 'How much is this?'], ['B', '九十 块 。', 'Ninety yuan.'], ['A', '太 贵 了 ！ 那 个 呢 ？', 'Too expensive! And that one?'], ['B', '那 个 三十 块 。', 'That one is thirty yuan.'], ['A', '好 ， 我 买 那 个 。', "OK, I'll buy that one."]],
      x: { 九十: ['jiǔshí', 'ninety'], 三十: ['sānshí', 'thirty'], 了: ['le', '(change / emphasis)'] },
      q: [['How much is this one?', '90 yuan', '30 yuan', '9 yuan'], ['What does A buy?', 'That one', 'This one', 'Nothing']] },
    { lines: [['A', '她 是 谁 ？', 'Who is she?'], ['B', '她 是 我 妈妈 。', 'She is my mom.'], ['A', '他 呢 ？', 'And him?'], ['B', '他 是 我 的 老师 。', 'He is my teacher.']],
      x: { 谁: ['shéi', 'who'] },
      q: [['Who is she?', "B's mom", "B's sister", "B's teacher"], ['Who is he?', "B's teacher", "B's dad", "B's friend"]] },
    { lines: [['A', '你 想 吃 什么 ？', 'What would you like to eat?'], ['B', '我 想 吃 饭 。 你 呢 ？', "I'd like a meal. And you?"], ['A', '我 不 吃 ， 我 想 喝 咖啡 。', "I won't eat, I'd like coffee."], ['B', '好 ， 我 喝 茶 。', "OK, I'll have tea."]],
      q: [['What does A want?', 'Coffee', 'Tea', 'A meal'], ['What does B drink?', 'Tea', 'Coffee', 'Water']] },
    { lines: [['A', '你 去 哪儿 ？', 'Where are you going?'], ['B', '我 去 学校 。 你 呢 ？', 'To school. And you?'], ['A', '我 去 朋友 家 。', "To a friend's home."], ['B', '你 朋友 家 在 哪儿 ？', "Where is your friend's home?"], ['A', '在 北京 。', 'In Beijing.']],
      x: { 北京: ['Běijīng', 'Beijing'] },
      q: [['Where is B going?', 'School', 'Home', 'Beijing'], ["Where is the friend's home?", 'Beijing', 'At the school', 'Here']] },
    { lines: [['A', '现在 几 点 ？', 'What time is it?'], ['B', '现在 三 点 。', "It's three o'clock."], ['A', '你 今天 去 学校 吗 ？', 'Are you going to school today?'], ['B', '不 去 ， 我 明天 去 。', "No, I'm going tomorrow."]],
      q: [['What time is it?', '3:00', '4:00', '10:00'], ['When does B go to school?', 'Tomorrow', 'Today', 'Yesterday']] },
    { lines: [['A', '你 会 说 中文 吗 ？', 'Can you speak Chinese?'], ['B', '我 会 说 一点 。', 'I can speak a little.'], ['A', '你 喜欢 中文 吗 ？', 'Do you like Chinese?'], ['B', '很 喜欢 ！ 你 也 喜欢 吗 ？', 'Very much! Do you like it too?'], ['A', '我 也 喜欢 。', 'I like it too.']],
      x: { 一点: ['yìdiǎn', 'a little'] },
      q: [['How much Chinese can B speak?', 'A little', 'None', 'A lot'], ['Does A like Chinese?', 'Yes', 'No', "Doesn't say"]] },
    { lines: [['A', '他们 是 谁 ？', 'Who are they?'], ['B', '他们 是 我 的 朋友 。', 'They are my friends.'], ['A', '他们 都 是 学生 吗 ？', 'Are they all students?'], ['B', '都 是 。', 'All of them.'], ['A', '他们 来 吗 ？', 'Are they coming?'], ['B', '来 ！', 'Yes!']],
      q: [['Who are they?', "B's friends", 'Teachers', "B's family"], ['Are they students?', 'All of them', 'Some of them', 'None']] },
    { lines: [['A', '我 可以 看 你 的 书 吗 ？', 'May I look at your book?'], ['B', '可以 。', 'Yes, you may.'], ['A', '你 看 电影 吗 ？', 'Do you watch movies?'], ['B', '我 很 喜欢 看 中国 电影 。', 'I really like Chinese movies.']],
      q: [['What does A want to look at?', "B's book", 'A movie', 'Tea'], ['What does B like?', 'Chinese movies', 'Books', 'Music']] },
    { lines: [['A', '你 家 大 吗 ？', 'Is your home big?'], ['B', '不 大 ， 很 小 。', "Not big, it's small."], ['A', '我 家 也 很 小 。', 'My home is small too.'], ['B', '对 ！ 小 家 很 好 。', 'Right! A small home is nice.']],
      q: [["How is B's home?", 'Small', 'Big', 'Far away'], ["How is A's home?", 'Small too', 'Big', 'In China']] },
    { lines: [['A', '请 坐 ！', 'Please sit!'], ['B', '谢谢 ！', 'Thanks!'], ['A', '请 等 一下 。', 'Please wait a moment.'], ['B', '没关系 。', 'No problem.'], ['A', '这 是 你 的 茶 。', "Here's your tea."], ['B', '谢谢 ！', 'Thank you!'], ['A', '不客气 。', "You're welcome."]],
      x: { 坐: ['zuò', 'to sit'] },
      q: [['What does A give B?', 'Tea', 'Coffee', 'Water'], ['What does B say to "wait a moment"?', 'No problem', 'Sorry', 'Goodbye']] },
    { lines: [['A', '你 今天 忙 吗 ？', 'Are you busy today?'], ['B', '很 忙 ， 我 还 在 工作 。', "Very. I'm still working."], ['A', '你 累 吗 ？', 'Are you tired?'], ['B', '很 累 。 我 没有 时间 吃 饭 。', "Very. I have no time to eat."]],
      q: [['What is B doing?', 'Still working', 'Eating', 'Sleeping'], ["What doesn't B have time for?", 'Eating', 'Work', 'Movies']] },
    { lines: [['A', '今天 天气 怎么样 ？', "How's the weather today?"], ['B', '很 热 。', 'Hot.'], ['A', '明天 呢 ？', 'And tomorrow?'], ['B', '明天 下雨 ， 很 冷 。', 'Rain tomorrow, and cold.'], ['A', '我 觉得 下雨 很 好 。', 'I think rain is nice.']],
      x: { 下雨: ['xià yǔ', 'to rain'] },
      q: [['How is the weather today?', 'Hot', 'Cold', 'Rainy'], ['How will tomorrow be?', 'Rainy and cold', 'Hot', 'Sunny']] },
    { lines: [['A', '你 怎么 回 家 ？', 'How are you getting home?'], ['B', '我 坐 车 回 家 。 你 呢 ？', 'By car. And you?'], ['A', '我 走 路 回 家 。', "I'm walking home."], ['B', '你 家 不 远 吗 ？', "Isn't your home far?"], ['A', '不 远 。', 'Not far.']],
      x: { 怎么: ['zěnme', 'how'], 远: ['yuǎn', 'far'] },
      q: [['How does B get home?', 'By car', 'Walking', 'By plane'], ['How does A get home?', 'Walking', 'By car', 'By plane']] },
    { lines: [['A', '我们 一起 去 吃 饭 吧 ！', "Let's go eat together!"], ['B', '好的 ！ 去 哪儿 ？', 'OK! Where?'], ['A', '去 那儿 吧 。', "Let's go there."], ['B', '走 吧 ！', "Let's go!"]],
      x: { 那儿: ['nàr', 'there'] },
      q: [['What do they plan?', 'To eat together', 'To study', 'To go home'], ["What is B's answer?", 'OK', 'No', 'Maybe later']] },
  ];

  // Simplified → Traditional for every character in the course that differs.
  const TRAD = Object.fromEntries('妈媽马馬骂罵吗嗎谢謝绿綠国國师師见見么麼学學这這个個两兩块塊钱錢贵貴买買东東书書饭飯儿兒现現几幾会會说說欢歡们們门門谁誰来來听聽电電对對请請关關系係气氣时時间間还還样樣觉覺热熱兴興飞飛机機车車认認识識爱愛习習条條视視脑腦没沒点點远遠讠言钅金饣食戋戔兑兌面麵'.match(/../g).map((p) => [p[0], p[1]]));

  // Learning pages: a short explanation for each lesson, read before practice.
  // ['p', text]  paragraph      ['ex', hanzi, pinyin, english]  example with audio
  // ['tone', n, text]  tone row  ['h', text]  small heading
  const LEARN_TONES = { title: 'The sounds of Mandarin', notes: [
    ['p', 'Every syllable in Mandarin has a tone. The tone changes the meaning, so it is part of the word, not decoration.'],
    ['ex', '妈', 'mā', 'mother'], ['ex', '麻', 'má', 'hemp'], ['ex', '马', 'mǎ', 'horse'], ['ex', '骂', 'mà', 'to scold'],
    ['h', 'The four tones'],
    ['tone', 1, 'High and flat. Hold one steady, high note.'],
    ['tone', 2, 'Rising, like asking “huh?”'],
    ['tone', 3, 'Low, dipping. In normal speech it mostly just stays low.'],
    ['tone', 4, 'Falling sharply, like a firm “No!”'],
    ['p', 'There is also a light, short neutral tone with no mark: 吗 ma.'],
    ['h', 'Pinyin letters that are not like English'],
    ['ex', '七', 'qī', 'q sounds like “ch” in cheese'],
    ['ex', '谢', 'xiè', 'x sounds like a soft “sh”'],
    ['ex', '中', 'zhōng', 'zh sounds like “j” in judge'],
    ['ex', '菜', 'cài', 'c sounds like “ts” in cats'],
    ['ex', '在', 'zài', 'z sounds like “ds” in reads'],
    ['ex', '日', 'rì', 'r is between English r and the “s” in pleasure'],
    ['ex', '绿', 'lǜ', 'ü: say “ee” with rounded lips'],
    ['p', 'Today you will train your ear: listen and pick the tone shape.'],
  ] };
  const LEARN_PAIRS = { title: 'Tones in words', notes: [
    ['p', 'Most words have two syllables, so you hear two tones in a row. Listen to the shape of the whole word.'],
    ['ex', '中国', 'Zhōngguó', 'China — high, then rising'],
    ['ex', '老师', 'lǎoshī', 'teacher — low, then high'],
    ['ex', '再见', 'zàijiàn', 'goodbye — falling, falling'],
    ['h', 'Three tone changes to know'],
    ['p', 'Two 3rd tones in a row: the first one becomes a 2nd tone. 你好 is written nǐ hǎo but said ní hǎo.'],
    ['ex', '你好', 'nǐ hǎo', 'hello (said ní hǎo)'],
    ['p', '不 bù becomes bú before a 4th tone.'],
    ['ex', '不是', 'bú shì', 'is not'],
    ['p', '一 yī becomes yí before a 4th tone and yì before the others.'],
    ['ex', '一下', 'yíxià', 'a moment'], ['ex', '一起', 'yìqǐ', 'together'],
  ] };
  const LEARN = [
    { title: 'Hello', notes: [
      ['p', 'Chinese words never change form: no endings, no conjugation. 我 is “I” and “me”; 好 is “good” and “well”.'],
      ['ex', '你好', 'nǐ hǎo', 'hello (literally “you good”)'],
      ['h', 'Questions with 吗'],
      ['p', 'Put 吗 at the end of a statement and it becomes a yes/no question. Nothing else moves.'],
      ['ex', '你好吗？', 'nǐ hǎo ma?', 'How are you?'] ] },
    { title: 'Being and not', notes: [
      ['p', '是 links two nouns: A 是 B.'], ['ex', '我是学生', 'wǒ shì xuésheng', 'I am a student'],
      ['p', 'Describing words do not use 是. Use 很 instead; here it is mostly glue, not a strong “very”.'],
      ['ex', '我很好', 'wǒ hěn hǎo', 'I am well'],
      ['p', '不 in front of a word makes it negative. Before a 4th tone it is said bú.'],
      ['ex', '他不是我', 'tā bú shì wǒ', 'he is not me'],
      ['p', '他 (he) and 她 (she) sound exactly the same: tā.'] ] },
    { title: 'Names', notes: [
      ['p', 'Question words sit exactly where the answer goes. Swap 什么 for your name and the question becomes the answer.'],
      ['ex', '你叫什么名字？', 'nǐ jiào shénme míngzi?', 'What is your name?'],
      ['ex', '我叫马克', 'wǒ jiào Mǎkè', 'I am called Mark'],
      ['p', '呢 after a word means “and …?”'], ['ex', '我很好，你呢？', 'wǒ hěn hǎo, nǐ ne?', "I'm well, and you?"],
      ['p', 'Country + 人 = a person from there.'], ['ex', '中国人', 'Zhōngguó rén', 'Chinese person'] ] },
    { title: 'Have and want', notes: [
      ['p', '有 means “to have”. Its negative uses 没, never 不: 没有.'],
      ['ex', '我没有', 'wǒ méiyǒu', "I don't have (it)"],
      ['p', '要 is a direct “want”; 想 is a softer “would like”.'],
      ['ex', '我想要这个', 'wǒ xiǎng yào zhège', "I'd like this one"],
      ['p', '这 is “this”, 那 is “that”.'] ] },
    { title: 'Numbers 1–5', notes: [
      ['p', 'To count things, put a measure word between the number and the noun. 个 is the general one.'],
      ['ex', '三个人', 'sān ge rén', 'three people'], ['ex', '这个', 'zhège', 'this one'],
      ['p', 'Before 个, “two” is usually 两 liǎng, not 二: 两个.'] ] },
    { title: 'Numbers 6–10', notes: [
      ['p', 'Bigger numbers are built like a sum: 十一 = 10 + 1, 二十 = 2 × 10.'],
      ['ex', '十一', 'shíyī', '11'], ['ex', '二十', 'èrshí', '20'], ['ex', '九十九', 'jiǔshíjiǔ', '99'],
      ['p', '块 is how people say “yuan” (money) in everyday speech.'], ['ex', '十块', 'shí kuài', 'ten yuan'] ] },
    { title: 'Shopping', notes: [
      ['p', '多少钱 is the question you will use most when buying something.'],
      ['ex', '这个多少钱？', 'zhège duōshao qián?', 'How much is this?'],
      ['p', '太 … 了 means “too …”.'], ['ex', '太贵了！', 'tài guì le!', 'Too expensive!'] ] },
    { title: 'Family and 的', notes: [
      ['p', '的 works like English “’s”: owner + 的 + thing.'],
      ['ex', '我的书', 'wǒ de shū', 'my book'], ['ex', '老师的名字', 'lǎoshī de míngzi', "the teacher's name"],
      ['p', 'For close people you can drop 的.'], ['ex', '我妈妈', 'wǒ māma', 'my mom'] ] },
    { title: 'Food and drink', notes: [
      ['p', 'Basic order is the same as English: who + does + what.'],
      ['ex', '我喝茶', 'wǒ hē chá', 'I drink tea'],
      ['p', '吃饭 (eat + meal) is how you say “have a meal”.'], ['ex', '吃饭', 'chī fàn', 'to eat (a meal)'] ] },
    { title: 'Places', notes: [
      ['p', '在 + place = to be at a place.'], ['ex', '我在家', 'wǒ zài jiā', "I'm at home"],
      ['p', '去 + place = to go there. No word for “to” is needed.'], ['ex', '我去学校', 'wǒ qù xuéxiào', "I'm going to school"],
      ['p', '哪儿 (where) sits where the place would be.'], ['ex', '你在哪儿？', 'nǐ zài nǎr?', 'Where are you?'] ] },
    { title: 'Time', notes: [
      ['p', 'Time words go before the verb, never at the end.'],
      ['ex', '我明天去', 'wǒ míngtiān qù', "I'm going tomorrow"],
      ['p', 'Telling the time: number + 点.'], ['ex', '三点', 'sān diǎn', "three o'clock"] ] },
    { title: 'Can and like', notes: [
      ['p', '会 = can, for skills you learned.'], ['ex', '我会说中文', 'wǒ huì shuō Zhōngwén', 'I can speak Chinese'],
      ['p', '也 (also) goes right before the verb.'], ['ex', '我也喜欢', 'wǒ yě xǐhuan', 'I like it too'] ] },
    { title: 'We, you all, they', notes: [
      ['p', 'Add 们 to make people plural.'], ['ex', '我们', 'wǒmen', 'we'], ['ex', '他们', 'tāmen', 'they'],
      ['p', '都 (all) goes before the verb.'], ['ex', '我们都是学生', 'wǒmen dōu shì xuésheng', 'we are all students'] ] },
    { title: 'Able and allowed', notes: [
      ['p', '能 = able to (possible); 可以 = allowed to (may).'],
      ['ex', '我可以看吗？', 'wǒ kěyǐ kàn ma?', 'May I look?'],
      ['p', '看 covers look, watch and read.'], ['ex', '看书', 'kàn shū', 'read a book'] ] },
    { title: 'Big and small', notes: [
      ['p', 'Describing words follow the subject directly, usually with 很.'],
      ['ex', '你家很大', 'nǐ jiā hěn dà', 'your home is big'],
      ['p', '对 means “correct”; 对不起 means “sorry”.'] ] },
    { title: 'Polite words', notes: [
      ['p', '请 + verb = please (do it).'], ['ex', '请坐', 'qǐng zuò', 'please sit'],
      ['p', 'Verb + 一下 makes a request softer and shorter.'], ['ex', '等一下', 'děng yíxià', 'wait a moment'] ] },
    { title: 'Work', notes: [
      ['p', '没 negates the past and “having”.'], ['ex', '我没有时间', 'wǒ méiyǒu shíjiān', "I don't have time"],
      ['p', '还 = still, before the verb.'], ['ex', '我还在工作', 'wǒ hái zài gōngzuò', "I'm still working"] ] },
    { title: 'Weather and feelings', notes: [
      ['p', '怎么样 at the end asks “how is …?”'], ['ex', '今天天气怎么样？', 'jīntiān tiānqì zěnmeyàng?', "How's the weather today?"],
      ['p', '觉得 = to think, to feel (an opinion).'], ['ex', '我觉得很冷', 'wǒ juéde hěn lěng', 'I feel cold'] ] },
    { title: 'Getting around', notes: [
      ['p', '坐 + vehicle = to take it.'], ['ex', '坐飞机', 'zuò fēijī', 'take a plane'],
      ['p', '回家 = go home.'], ['ex', '我回家', 'wǒ huí jiā', "I'm going home"] ] },
    { title: 'Together', notes: [
      ['p', '吧 at the end makes a suggestion: “let’s …”.'], ['ex', '我们走吧', 'wǒmen zǒu ba', "let's go"],
      ['p', '和 (and) only joins nouns, not sentences.'], ['ex', '我和你', 'wǒ hé nǐ', 'you and me'] ] },
  ];

  const course = [
    { kind: 'tones', ...LEARN_TONES, items: [1, 2, 3, 4].map((t) => ({ id: 't' + t, kind: 'tone', tone: t, hz: TONES[t][0][0], py: TONES[t].slice(0, 3).map((x) => x[1]).join(' · ') })) },
    { kind: 'pairs', ...LEARN_PAIRS, items: [['中国', 'Zhōngguó', '12', 'China'], ['老师', 'lǎoshī', '31', 'teacher'], ['学校', 'xuéxiào', '24', 'school'], ['再见', 'zàijiàn', '44', 'goodbye']]
      .map(([hz, py, p, en]) => ({ id: 'tp:' + hz, kind: 'pair', pattern: p, hz, py, en })) },
    // after every 5 word lessons: a test day over everything learned so far
    ...WORDS.flatMap((items, i) => [{
      kind: 'words', ...LEARN[i], dialogue: DIALOGUES[i],
      items: items.map(([hz, py, en, x]) => Array.isArray(x)
        ? { id: 's:' + hz, kind: 'sentence', hz, py, en, words: x }
        : { id: hz, kind: 'word', hz, py, en, hint: x || null }),
    }, ...((i + 1) % 5 === 0 ? [{ kind: 'test', title: 'Test', notes: [], items: [] }] : [])]),
  ];
  course.forEach((l, n) => l.items.forEach((i) => { i.lesson = n; }));
  window.MIFTAH = { course, TONES, PAIRS, TRAD };
})();
