// Arabic for the Quran, Sunnah and Islamic books — for learners who can already read.
// Vocabulary first, chosen by frequency in the Quran and in hadith / fiqh texts, taught through roots.
// Word: [arabic, root, english, hint?]   Phrase (built in practice): [arabic, source, english, [words]]
// Notes: ['p', text] ['h', heading] ['ex', arabic, root-or-note, english]
// Text: lines [label, 'space separated words', english], src, q, x (glosses for forms not in the word list)
(() => {
  const L = [
    { title: 'Al-Fātiḥa · I',
      notes: [
        ['p', 'You already read Arabic, so this course is about meaning: the words that appear most in the Quran, the Sunnah and Islamic books, in the order you will meet them.'],
        ['p', 'Every word shows its root. Learn a root once and you recognise its whole family.'],
        ['h', 'Root ر ح م · mercy'],
        ['ex', 'رَحْمَة', 'noun', 'mercy'],
        ['ex', 'الرَّحْمَٰن', 'pattern فَعْلَان', 'the Most Merciful — mercy overflowing'],
        ['ex', 'الرَّحِيم', 'pattern فَعِيل', 'the Especially Merciful — mercy constant'],
        ['p', 'In يَوْمِ الدِّينِ, الدِّين means recompense: the Day of Judgement.'],
      ],
      words: [['اللَّه', 'ا ل ه', 'Allah'], ['رَبّ', 'ر ب ب', 'Lord, Sustainer'], ['الْحَمْد', 'ح م د', 'praise'], ['الْعَالَمِين', 'ع ل م', 'the worlds (all creation)'],
        ['الرَّحْمَٰن', 'ر ح م', 'the Most Merciful'], ['الرَّحِيم', 'ر ح م', 'the Especially Merciful'], ['يَوْم', 'ي و م', 'day'], ['الدِّين', 'د ي ن', 'religion; recompense']],
      phrase: ['الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', 'al-Fātiḥa 1:2', 'All praise is for Allah, Lord of the worlds.', ['الْحَمْدُ', 'لِلَّهِ', 'رَبِّ', 'الْعَالَمِينَ']],
      text: { src: 'al-Fātiḥa 1:1–4', lines: [
        ['', 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', 'In the name of Allah, the Most Merciful, the Especially Merciful.'],
        ['', 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', 'All praise is for Allah, Lord of the worlds,'],
        ['', 'الرَّحْمَٰنِ الرَّحِيمِ', 'the Most Merciful, the Especially Merciful,'],
        ['', 'مَالِكِ يَوْمِ الدِّينِ', 'Master of the Day of Judgement.']],
        x: { بِسْمِ: ['بِـ + اسْم', 'in the name of'], لِلَّهِ: ['لِـ + اللَّه', 'for Allah, belongs to Allah'], مَالِكِ: ['م ل ك', 'Master, Owner'] },
        q: [['Who is praised?', 'Allah', 'The prophets', 'The people'], ['Which day is mentioned?', 'The Day of Judgement', 'Friday', 'The day of Hajj']] } },

    { title: 'Al-Fātiḥa · II',
      notes: [
        ['p', 'Putting إِيَّاكَ first means “You alone”. Moving a word to the front gives it emphasis and exclusivity.'],
        ['h', 'Present tense: the prefix tells you who'],
        ['ex', 'أَعْبُدُ', 'أ = I', 'I worship'], ['ex', 'نَعْبُدُ', 'ن = we', 'we worship'],
        ['ex', 'تَعْبُدُ', 'ت = you / she', 'you worship'], ['ex', 'يَعْبُدُ', 'ي = he', 'he worships'],
        ['h', 'Root ه د ي · guidance'],
        ['ex', 'هُدًى', 'noun', 'guidance'], ['ex', 'اهْدِنَا', 'command + نَا', 'guide us'],
      ],
      words: [['إِيَّاكَ', '—', 'You alone (as object)'], ['نَعْبُدُ', 'ع ب د', 'we worship'], ['نَسْتَعِينُ', 'ع و ن', 'we ask for help'], ['اهْدِنَا', 'ه د ي', 'guide us'],
        ['الصِّرَاط', 'ص ر ط', 'the path'], ['الْمُسْتَقِيم', 'ق و م', 'straight'], ['الَّذِينَ', '—', 'those who'], ['أَنْعَمْتَ', 'ن ع م', 'You have blessed']],
      phrase: ['إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ', 'al-Fātiḥa 1:5', 'You alone we worship and You alone we ask for help.', ['إِيَّاكَ', 'نَعْبُدُ', 'وَإِيَّاكَ', 'نَسْتَعِينُ']],
      text: { src: 'al-Fātiḥa 1:5–7', lines: [
        ['', 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ', 'You alone we worship and You alone we ask for help.'],
        ['', 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ', 'Guide us to the straight path,'],
        ['', 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ', 'the path of those You have blessed,'],
        ['', 'غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ', 'not of those who earned anger, nor of those astray.']],
        x: { عَلَيْهِمْ: ['عَلَى + هُم', 'upon them'], غَيْرِ: ['غ ي ر', 'not, other than'], الْمَغْضُوبِ: ['غ ض ب', 'those who earned anger'], وَلَا: ['وَ + لَا', 'and not'], الضَّالِّينَ: ['ض ل ل', 'those astray'] },
        q: [['What do we ask for?', 'Guidance to the straight path', 'Wealth', 'Rain'], ['Whom do we worship?', 'Allah alone', 'The prophets', 'Our ancestors']] } },

    { title: 'The small words',
      notes: [
        ['p', 'These eight little words are among the most frequent in the whole Quran. بِـ and لِـ are written joined to the next word.'],
        ['ex', 'لِلَّهِ', 'لِـ + اللَّه', 'for Allah, belongs to Allah'], ['ex', 'بِسْمِ اللَّهِ', 'بِـ + اسْم', 'in the name of Allah'],
        ['p', 'عَلَى and إِلَى take pronoun endings:'],
        ['ex', 'عَلَيْهِمْ', 'عَلَى + هُم', 'upon them'], ['ex', 'إِلَيْهِ', 'إِلَى + هُ', 'to Him'],
      ],
      words: [['مِنْ', '—', 'from, of'], ['فِي', '—', 'in'], ['عَلَى', '—', 'on, upon'], ['إِلَى', '—', 'to, towards'],
        ['عَنْ', '—', 'about, from'], ['مَعَ', '—', 'with'], ['بِـ', '—', 'with, by, in'], ['لِـ', '—', 'for, belonging to']],
      phrase: ['وَإِلَى اللَّهِ تُرْجَعُ الْأُمُورُ', 'al-Baqara 2:210', 'And to Allah all matters are returned.', ['وَإِلَى', 'اللَّهِ', 'تُرْجَعُ', 'الْأُمُورُ']],
      text: { src: '94:6 · 2:153 · 2:210', lines: [
        ['', 'إِنَّ مَعَ الْعُسْرِ يُسْرًا', 'Indeed, with hardship comes ease.'],
        ['', 'إِنَّ اللَّهَ مَعَ الصَّابِرِينَ', 'Indeed, Allah is with the patient.'],
        ['', 'وَإِلَى اللَّهِ تُرْجَعُ الْأُمُورُ', 'And to Allah all matters are returned.']],
        x: { إِنَّ: ['—', 'indeed'], الْعُسْرِ: ['ع س ر', 'hardship'], يُسْرًا: ['ي س ر', 'ease'], الصَّابِرِينَ: ['ص ب ر', 'the patient'], تُرْجَعُ: ['ر ج ع', 'are returned'], الْأُمُورُ: ['أ م ر', 'matters'] },
        q: [['What comes with hardship?', 'Ease', 'More hardship', 'Wealth'], ['Who is Allah with?', 'The patient', 'The rich', 'The strong']] } },

    { title: 'No, only, indeed',
      notes: [
        ['p', 'Arabic has several words for “not”, each with a job:'],
        ['ex', 'لَا يَعْلَمُ', 'present', 'he does not know'], ['ex', 'لَمْ يَعْلَمْ', 'past', 'he did not know'],
        ['ex', 'لَنْ يَعْلَمَ', 'future', 'he will never know'], ['ex', 'مَا عَلِمَ', 'past', 'he did not know'],
        ['p', 'لَا … إِلَّا means “no … except”: the strongest way to say “only”.'],
      ],
      words: [['لَا', '—', 'no, not'], ['مَا', '—', 'not; what'], ['لَمْ', '—', 'did not'], ['لَنْ', '—', 'will never'],
        ['إِنَّ', '—', 'indeed, truly'], ['إِلَّا', '—', 'except'], ['قَدْ', '—', 'indeed, already (before a past verb)'], ['كُلّ', 'ك ل ل', 'every, all']],
      phrase: ['لَا إِلَٰهَ إِلَّا اللَّهُ', 'the testimony of faith', 'There is no god except Allah.', ['لَا', 'إِلَٰهَ', 'إِلَّا', 'اللَّهُ']],
      text: { src: 'Shahāda · 2:20 · 112:3', lines: [
        ['', 'لَا إِلَٰهَ إِلَّا اللَّهُ', 'There is no god except Allah.'],
        ['', 'إِنَّ اللَّهَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ', 'Indeed, Allah has power over everything.'],
        ['', 'لَمْ يَلِدْ وَلَمْ يُولَدْ', 'He did not give birth, nor was He born.']],
        x: { إِلَٰهَ: ['أ ل ه', 'god'], شَيْءٍ: ['ش ي أ', 'thing'], قَدِيرٌ: ['ق د ر', 'all-powerful'], يَلِدْ: ['و ل د', 'give birth'], يُولَدْ: ['و ل د', 'be born'] },
        q: [['What does Allah have power over?', 'Everything', 'Only the heavens', 'Some things'], ['What does لَمْ يَلِدْ say?', 'He did not give birth', 'He will give birth', 'He was born']] } },

    { title: 'He, they, we',
      notes: [
        ['p', 'Pronouns also attach as endings — you will see these on every page:'],
        ['ex', 'رَبِّي', 'ـِي', 'my Lord'], ['ex', 'رَبُّكَ', 'ـكَ', 'your Lord'], ['ex', 'رَبُّهُ', 'ـهُ', 'his Lord'],
        ['ex', 'رَبُّنَا', 'ـنَا', 'our Lord'], ['ex', 'رَبُّكُمْ', 'ـكُمْ', 'your (all) Lord'], ['ex', 'رَبُّهُمْ', 'ـهُمْ', 'their Lord'],
      ],
      words: [['هُوَ', '—', 'he, it'], ['هِيَ', '—', 'she, it'], ['هُمْ', '—', 'they'], ['أَنْتَ', '—', 'you'],
        ['أَنْتُمْ', '—', 'you (all)'], ['نَحْنُ', '—', 'we'], ['أَنَا', '—', 'I'], ['الَّذِي', '—', 'who, which']],
      phrase: ['قُلْ هُوَ اللَّهُ أَحَدٌ', 'al-Ikhlāṣ 112:1', 'Say: He is Allah, the One.', ['قُلْ', 'هُوَ', 'اللَّهُ', 'أَحَدٌ']],
      text: { src: 'al-Ikhlāṣ 112:1–4', lines: [
        ['', 'قُلْ هُوَ اللَّهُ أَحَدٌ', 'Say: He is Allah, the One.'],
        ['', 'اللَّهُ الصَّمَدُ', 'Allah, the Eternal Refuge.'],
        ['', 'لَمْ يَلِدْ وَلَمْ يُولَدْ', 'He did not give birth, nor was He born,'],
        ['', 'وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ', 'and there is none equal to Him.']],
        x: { قُلْ: ['ق و ل', 'say!'], أَحَدٌ: ['أ ح د', 'one'], الصَّمَدُ: ['ص م د', 'the Eternal Refuge'], يَلِدْ: ['و ل د', 'give birth'], يُولَدْ: ['و ل د', 'be born'], يَكُنْ: ['ك و ن', 'be'], لَهُ: ['لِـ + هُ', 'to Him'], كُفُوًا: ['ك ف أ', 'equal'] },
        q: [['How is Allah described in the first verse?', 'One', 'Strong', 'Near'], ['Is anyone equal to Him?', 'No one', 'The angels', 'The prophets']] } },

    { title: 'Said, was, made',
      notes: [
        ['p', 'قَالَ (“he said”) appears over a thousand times in the Quran — one of its most frequent verbs.'],
        ['h', 'Past tense: the ending tells you who'],
        ['ex', 'قَالَ', 'he', 'he said'], ['ex', 'قَالَتْ', 'she', 'she said'], ['ex', 'قَالُوا', 'they', 'they said'], ['ex', 'قُلْتُ', 'I', 'I said'],
        ['p', 'قُلْ (“say!”) opens many surahs: the Prophet ﷺ is told what to say.'],
      ],
      words: [['قَالَ', 'ق و ل', 'he said'], ['قُلْ', 'ق و ل', 'say!'], ['كَانَ', 'ك و ن', 'he / it was'], ['جَعَلَ', 'ج ع ل', 'he made, placed'],
        ['خَلَقَ', 'خ ل ق', 'he created'], ['شَيْء', 'ش ي أ', 'thing'], ['اقْرَأْ', 'ق ر أ', 'read! recite!'], ['اسْم', 'س م و', 'name']],
      phrase: ['اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ', 'al-ʿAlaq 96:1', 'Read in the name of your Lord who created.', ['اقْرَأْ', 'بِاسْمِ', 'رَبِّكَ', 'الَّذِي', 'خَلَقَ']],
      text: { src: '96:1–2 · 5:120', lines: [
        ['', 'اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ', 'Read in the name of your Lord who created,'],
        ['', 'خَلَقَ الْإِنْسَانَ مِنْ عَلَقٍ', 'created man from a clinging clot.'],
        ['', 'وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ', 'And He has power over all things.']],
        x: { رَبِّكَ: ['ر ب ب', 'your Lord'], الْإِنْسَانَ: ['أ ن س', 'man, the human being'], عَلَقٍ: ['ع ل ق', 'a clinging clot'], قَدِيرٌ: ['ق د ر', 'all-powerful'] },
        q: [['What is the first command?', 'Read', 'Pray', 'Travel'], ['What was man created from?', 'A clinging clot', 'Light', 'Fire']] } },

    { title: 'Knowledge · ع ل م',
      notes: [
        ['p', 'One root, a whole family. Learn the patterns and you can guess new words:'],
        ['ex', 'عَالِم', 'فَاعِل = the doer', 'one who knows, a scholar'], ['ex', 'مَعْلُوم', 'مَفْعُول = what is done', 'known'],
        ['ex', 'عَلِيم', 'فَعِيل = constant', 'All-Knowing'], ['ex', 'عَلَّمَ', 'فَعَّلَ = make someone do', 'he taught'],
        ['ex', 'تَعَلَّمَ', 'تَفَعَّلَ = do for oneself', 'he learned'],
        ['p', 'The plural of عَالِم is الْعُلَمَاء — the scholars.'],
      ],
      words: [['عِلْم', 'ع ل م', 'knowledge'], ['عَلِمَ', 'ع ل م', 'he knew'], ['يَعْلَمُ', 'ع ل م', 'he knows'], ['عَالِم', 'ع ل م', 'scholar'],
        ['عَلِيم', 'ع ل م', 'All-Knowing'], ['عَلَّمَ', 'ع ل م', 'he taught'], ['تَعَلَّمَ', 'ع ل م', 'he learned'], ['زِدْنِي', 'ز ي د', 'increase me']],
      phrase: ['وَقُلْ رَبِّ زِدْنِي عِلْمًا', 'Ṭā Hā 20:114', 'And say: My Lord, increase me in knowledge.', ['وَقُلْ', 'رَبِّ', 'زِدْنِي', 'عِلْمًا']],
      text: { src: '20:114 · al-Bukhārī 5027 · 2:282', lines: [
        ['', 'وَقُلْ رَبِّ زِدْنِي عِلْمًا', 'And say: My Lord, increase me in knowledge.'],
        ['', 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ', 'The best of you are those who learn the Quran and teach it.'],
        ['', 'وَاللَّهُ بِكُلِّ شَيْءٍ عَلِيمٌ', 'And Allah knows everything.']],
        x: { خَيْرُكُمْ: ['خ ي ر', 'the best of you'], مَنْ: ['—', 'whoever, the one who'], الْقُرْآنَ: ['ق ر أ', 'the Quran'], وَعَلَّمَهُ: ['ع ل م', 'and taught it'], شَيْءٍ: ['ش ي أ', 'thing'] },
        q: [['What does the believer ask for more of?', 'Knowledge', 'Wealth', 'Children'], ['Who are the best people, in the hadith?', 'Those who learn and teach the Quran', 'Those who travel far', 'The wealthy']] } },

    { title: 'Faith and deeds',
      notes: [
        ['p', 'الَّذِينَ آمَنُوا — “those who believe” — appears more than two hundred times. Learn it as one block.'],
        ['ex', 'يَا أَيُّهَا الَّذِينَ آمَنُوا', '—', 'O you who believe'],
        ['h', 'Pattern مُفْعِل · the one who does it'],
        ['ex', 'مُؤْمِن', 'أ م ن', 'one who believes'], ['ex', 'مُسْلِم', 'س ل م', 'one who submits'], ['ex', 'مُحْسِن', 'ح س ن', 'one who does good'],
      ],
      words: [['آمَنَ', 'أ م ن', 'he believed'], ['إِيمَان', 'أ م ن', 'faith'], ['مُؤْمِن', 'أ م ن', 'believer'], ['كَفَرَ', 'ك ف ر', 'he disbelieved'],
        ['كَافِر', 'ك ف ر', 'disbeliever'], ['عَمِلَ', 'ع م ل', 'he did, worked'], ['عَمَل', 'ع م ل', 'deed, action'], ['صَالِح', 'ص ل ح', 'righteous, good']],
      phrase: ['إِنَّ الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ', 'al-Baqara 2:277', 'Indeed, those who believe and do righteous deeds…', ['إِنَّ', 'الَّذِينَ', 'آمَنُوا', 'وَعَمِلُوا', 'الصَّالِحَاتِ']],
      text: { src: '2:153 · 2:277 · al-Bukhārī 10', lines: [
        ['', 'يَا أَيُّهَا الَّذِينَ آمَنُوا', 'O you who believe,'],
        ['', 'إِنَّ الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ', 'Indeed, those who believe and do righteous deeds…'],
        ['', 'الْمُسْلِمُ مَنْ سَلِمَ الْمُسْلِمُونَ مِنْ لِسَانِهِ وَيَدِهِ', 'The Muslim is the one from whose tongue and hand the Muslims are safe.']],
        x: { يَا: ['—', 'O (calling)'], أَيُّهَا: ['—', 'O (calling)'], آمَنُوا: ['أ م ن', 'they believed'], وَعَمِلُوا: ['ع م ل', 'and they did'], الصَّالِحَاتِ: ['ص ل ح', 'righteous deeds'],
          الْمُسْلِمُ: ['س ل م', 'the Muslim'], مَنْ: ['—', 'the one who'], سَلِمَ: ['س ل م', 'are safe'], الْمُسْلِمُونَ: ['س ل م', 'the Muslims'], لِسَانِهِ: ['ل س ن', 'his tongue'], وَيَدِهِ: ['ي د ي', 'and his hand'] },
        q: [['What goes together with faith?', 'Righteous deeds', 'Travel', 'Wealth'], ['Who is the Muslim, in the hadith?', 'One whose tongue and hand others are safe from', 'One who prays the most', 'One who knows the most']] } },

    { title: 'Worship',
      notes: [
        ['p', 'Commands to a group end in ـُوا: أَقِيمُوا (establish!), آتُوا (give!), اذْكُرُوا (remember!).'],
        ['ex', 'اذْكُرُوا اللَّهَ', 'ذ ك ر', 'remember Allah'],
        ['p', 'Root ذ ك ر gives ذِكْر (remembrance), ذَكَرَ (he remembered) and تَذْكِرَة (a reminder).'],
      ],
      words: [['صَلَاة', 'ص ل و', 'prayer'], ['زَكَاة', 'ز ك و', 'zakah, obligatory charity'], ['صِيَام', 'ص و م', 'fasting'], ['حَجّ', 'ح ج ج', 'pilgrimage'],
        ['عِبَادَة', 'ع ب د', 'worship'], ['ذِكْر', 'ذ ك ر', 'remembrance'], ['دُعَاء', 'د ع و', 'supplication'], ['أَقِيمُوا', 'ق و م', 'establish!']],
      phrase: ['وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ', 'al-Baqara 2:43', 'And establish prayer and give zakah.', ['وَأَقِيمُوا', 'الصَّلَاةَ', 'وَآتُوا', 'الزَّكَاةَ']],
      text: { src: '2:43 · 2:152 · 2:183', lines: [
        ['', 'وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ', 'And establish prayer and give zakah.'],
        ['', 'فَاذْكُرُونِي أَذْكُرْكُمْ', 'So remember Me; I will remember you.'],
        ['', 'يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ', 'O you who believe, fasting has been prescribed for you.']],
        x: { وَآتُوا: ['أ ت ي', 'and give'], فَاذْكُرُونِي: ['ذ ك ر', 'so remember Me'], أَذْكُرْكُمْ: ['ذ ك ر', 'I will remember you'], يَا: ['—', 'O (calling)'], أَيُّهَا: ['—', 'O (calling)'],
          آمَنُوا: ['أ م ن', 'they believed'], كُتِبَ: ['ك ت ب', 'has been prescribed'], عَلَيْكُمُ: ['عَلَى + كُم', 'upon you'] },
        q: [['What happens when you remember Allah?', 'Allah remembers you', 'You become rich', 'Nothing is promised'], ['What was prescribed in 2:183?', 'Fasting', 'Hajj', 'Zakah']] } },

    { title: 'People',
      notes: [
        ['h', 'Iḍāfa · two nouns side by side'],
        ['p', 'Put two nouns together to say “the … of …”. The first loses its ال.'],
        ['ex', 'رَسُولُ اللَّهِ', '—', 'the Messenger of Allah'], ['ex', 'عَبْدُ اللَّهِ', '—', 'the servant of Allah'], ['ex', 'رَبُّ النَّاسِ', '—', 'the Lord of mankind'],
        ['p', 'Many plurals change inside the word: رَسُول → رُسُل, نَبِيّ → أَنْبِيَاء, عَبْد → عِبَاد, نَفْس → أَنْفُس.'],
      ],
      words: [['النَّاس', 'ن و س', 'people, mankind'], ['قَوْم', 'ق و م', 'a people, nation'], ['نَفْس', 'ن ف س', 'soul, self'], ['رَسُول', 'ر س ل', 'messenger'],
        ['نَبِيّ', 'ن ب أ', 'prophet'], ['عَبْد', 'ع ب د', 'servant (of Allah)'], ['أَخ', 'أ خ و', 'brother'], ['أَحَد', 'أ ح د', 'one, anyone']],
      phrase: ['مُحَمَّدٌ رَسُولُ اللَّهِ', 'al-Fatḥ 48:29', 'Muhammad is the Messenger of Allah.', ['مُحَمَّدٌ', 'رَسُولُ', 'اللَّهِ']],
      text: { src: '48:29 · al-Bukhārī 13 · 114:1', lines: [
        ['', 'مُحَمَّدٌ رَسُولُ اللَّهِ', 'Muhammad is the Messenger of Allah.'],
        ['', 'لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لِأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ', 'None of you truly believes until he loves for his brother what he loves for himself.'],
        ['', 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ', 'Say: I seek refuge in the Lord of mankind.']],
        x: { مُحَمَّدٌ: ['ح م د', 'Muhammad'], يُؤْمِنُ: ['أ م ن', 'believes'], أَحَدُكُمْ: ['أ ح د', 'one of you'], حَتَّى: ['—', 'until'], يُحِبَّ: ['ح ب ب', 'loves'], يُحِبُّ: ['ح ب ب', 'loves'],
          لِأَخِيهِ: ['أ خ و', 'for his brother'], لِنَفْسِهِ: ['ن ف س', 'for himself'], أَعُوذُ: ['ع و ذ', 'I seek refuge'] },
        q: [['What must you love for your brother?', 'What you love for yourself', 'Wealth', 'Success'], ['In whom do we seek refuge (114:1)?', 'The Lord of mankind', 'The people', 'The messengers']] } },

    { title: 'Heavens and earth',
      notes: [
        ['p', 'آيَة means both a sign in creation and a verse of the Quran — the Quran calls both “signs”.'],
        ['p', 'Plural ـَات: آيَة → آيَات, سَمَاء → سَمَاوَات.'],
      ],
      words: [['السَّمَاء', 'س م و', 'the sky, heaven'], ['السَّمَاوَات', 'س م و', 'the heavens'], ['الْأَرْض', 'أ ر ض', 'the earth'], ['اللَّيْل', 'ل ي ل', 'the night'],
        ['النَّهَار', 'ن ه ر', 'the daytime'], ['الشَّمْس', 'ش م س', 'the sun'], ['الْمَاء', 'م و ه', 'water'], ['آيَة', 'أ ي ي', 'sign; verse']],
      phrase: ['خَلَقَ السَّمَاوَاتِ وَالْأَرْضَ', 'al-Anʿām 6:1', 'He created the heavens and the earth.', ['خَلَقَ', 'السَّمَاوَاتِ', 'وَالْأَرْضَ']],
      text: { src: 'Āl ʿImrān 3:190', lines: [
        ['', 'إِنَّ فِي خَلْقِ السَّمَاوَاتِ وَالْأَرْضِ', 'Indeed, in the creation of the heavens and the earth'],
        ['', 'وَاخْتِلَافِ اللَّيْلِ وَالنَّهَارِ', 'and the alternation of night and day'],
        ['', 'لَآيَاتٍ لِأُولِي الْأَلْبَابِ', 'are signs for people of understanding.']],
        x: { خَلْقِ: ['خ ل ق', 'the creation'], وَاخْتِلَافِ: ['خ ل ف', 'and the alternation'], لَآيَاتٍ: ['أ ي ي', '(truly) signs'], لِأُولِي: ['—', 'for those of'], الْأَلْبَابِ: ['ل ب ب', 'understanding, minds'] },
        q: [['What are the heavens, earth, night and day?', 'Signs', 'Punishments', 'Stories'], ['For whom are they signs?', 'People of understanding', 'The angels', 'No one']] } },

    { title: 'This world and the next',
      notes: [
        ['p', 'الدُّنْيَا literally means “the nearer (life)” and الْآخِرَة “the last (life)”.'],
        ['p', 'يَوْمُ الْقِيَامَةِ comes from ق و م, “to stand”: the day everyone stands.'],
        ['ex', 'يَوْمُ الْقِيَامَةِ', 'ق و م', 'the Day of Resurrection'],
      ],
      words: [['الدُّنْيَا', 'د ن و', 'this world'], ['الْآخِرَة', 'أ خ ر', 'the Hereafter'], ['الْجَنَّة', 'ج ن ن', 'Paradise'], ['النَّار', 'ن و ر', 'the Fire'],
        ['عَذَاب', 'ع ذ ب', 'punishment'], ['الْمَوْت', 'م و ت', 'death'], ['حَسَنَة', 'ح س ن', 'a good thing, good deed'], ['الْقِيَامَة', 'ق و م', 'the Resurrection']],
      phrase: ['كُلُّ نَفْسٍ ذَائِقَةُ الْمَوْتِ', 'Āl ʿImrān 3:185', 'Every soul will taste death.', ['كُلُّ', 'نَفْسٍ', 'ذَائِقَةُ', 'الْمَوْتِ']],
      text: { src: 'al-Baqara 2:201', lines: [
        ['', 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً', 'Our Lord, give us good in this world'],
        ['', 'وَفِي الْآخِرَةِ حَسَنَةً', 'and good in the Hereafter,'],
        ['', 'وَقِنَا عَذَابَ النَّارِ', 'and protect us from the punishment of the Fire.']],
        x: { رَبَّنَا: ['ر ب ب', 'our Lord'], آتِنَا: ['أ ت ي', 'give us'], وَقِنَا: ['و ق ي', 'and protect us'], ذَائِقَةُ: ['ذ و ق', 'will taste'] },
        q: [['Where do we ask for good?', 'In this world and the Hereafter', 'Only in this world', 'Only in Paradise'], ['What do we ask protection from?', 'The punishment of the Fire', 'Poverty', 'Illness']] } },

    { title: 'Guidance and truth',
      notes: [
        ['p', 'Root و ق ي means “to protect”. تَقْوَى is guarding yourself from Allah’s displeasure; الْمُتَّقِين are those who do it.'],
        ['ex', 'تَقْوَى', 'و ق ي', 'God-consciousness'], ['ex', 'اتَّقُوا اللَّهَ', 'و ق ي', 'be conscious of Allah'],
      ],
      words: [['هُدًى', 'ه د ي', 'guidance'], ['الْكِتَاب', 'ك ت ب', 'the Book'], ['حَقّ', 'ح ق ق', 'truth; right'], ['بَاطِل', 'ب ط ل', 'falsehood'],
        ['نُور', 'ن و ر', 'light'], ['الْمُتَّقِين', 'و ق ي', 'the God-conscious'], ['رَيْب', 'ر ي ب', 'doubt'], ['ذَٰلِكَ', '—', 'that']],
      phrase: ['ذَٰلِكَ الْكِتَابُ لَا رَيْبَ فِيهِ', 'al-Baqara 2:2', 'That is the Book; there is no doubt in it.', ['ذَٰلِكَ', 'الْكِتَابُ', 'لَا', 'رَيْبَ', 'فِيهِ']],
      text: { src: '2:2 · 17:81', lines: [
        ['', 'ذَٰلِكَ الْكِتَابُ لَا رَيْبَ فِيهِ', 'That is the Book; there is no doubt in it,'],
        ['', 'هُدًى لِلْمُتَّقِينَ', 'guidance for the God-conscious.'],
        ['', 'وَقُلْ جَاءَ الْحَقُّ وَزَهَقَ الْبَاطِلُ', 'And say: Truth has come and falsehood has vanished.']],
        x: { فِيهِ: ['فِي + هِ', 'in it'], جَاءَ: ['ج ي أ', 'has come'], وَزَهَقَ: ['ز ه ق', 'and has vanished'] },
        q: [['What is not in the Book?', 'Doubt', 'Guidance', 'Light'], ['What vanished when truth came?', 'Falsehood', 'Darkness', 'Fear']] } },

    { title: 'The heart',
      notes: [
        ['p', 'إِنَّمَا means “only, nothing but”.'],
        ['p', 'Feminine plural ـَات: نِيَّة → نِيَّات, صَالِحَة → صَالِحَات, آيَة → آيَات.'],
        ['ex', 'الْأَعْمَال', 'ع م ل', 'deeds (plural of عَمَل)'],
      ],
      words: [['قَلْب', 'ق ل ب', 'heart'], ['نِيَّة', 'ن و ي', 'intention'], ['خَيْر', 'خ ي ر', 'good; better'], ['شَرّ', 'ش ر ر', 'evil'],
        ['يُحِبّ', 'ح ب ب', 'he loves'], ['صَبْر', 'ص ب ر', 'patience'], ['خَوْف', 'خ و ف', 'fear'], ['شُكْر', 'ش ك ر', 'gratitude']],
      phrase: ['إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ', 'al-Bukhārī 1', 'Actions are only by intentions.', ['إِنَّمَا', 'الْأَعْمَالُ', 'بِالنِّيَّاتِ']],
      text: { src: 'al-Bukhārī 1 · 2:195', lines: [
        ['', 'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ', 'Actions are only by intentions,'],
        ['', 'وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى', 'and each person will have only what he intended.'],
        ['', 'إِنَّ اللَّهَ يُحِبُّ الْمُحْسِنِينَ', 'Indeed, Allah loves those who do good.']],
        x: { إِنَّمَا: ['—', 'only'], وَإِنَّمَا: ['—', 'and only'], الْأَعْمَالُ: ['ع م ل', 'deeds'], بِالنِّيَّاتِ: ['ن و ي', 'by intentions'], امْرِئٍ: ['م ر أ', 'person'], نَوَى: ['ن و ي', 'he intended'], الْمُحْسِنِينَ: ['ح س ن', 'those who do good'] },
        q: [['What are actions judged by?', 'Intentions', 'Results', 'Their size'], ['Whom does Allah love (2:195)?', 'Those who do good', 'The wealthy', 'Everyone equally']] } },

    { title: 'Names of Allah',
      notes: [
        ['p', 'Many names of Allah use the pattern فَعِيل (a constant quality) or فَعُول (abundance): عَلِيم, حَكِيم, سَمِيع, بَصِير, غَفُور.'],
        ['p', 'Verses often end with two names:'],
        ['ex', 'وَهُوَ السَّمِيعُ الْعَلِيمُ', '2:137', 'and He is the All-Hearing, the All-Knowing'], ['ex', 'وَاللَّهُ غَفُورٌ رَحِيمٌ', '2:218', 'and Allah is Forgiving, Merciful'],
      ],
      words: [['الْحَيّ', 'ح ي ي', 'the Ever-Living'], ['الْقَيُّوم', 'ق و م', 'the Self-Sustaining'], ['الْغَفُور', 'غ ف ر', 'the Forgiving'], ['الْحَكِيم', 'ح ك م', 'the Wise'],
        ['السَّمِيع', 'س م ع', 'the All-Hearing'], ['الْبَصِير', 'ب ص ر', 'the All-Seeing'], ['الْعَزِيز', 'ع ز ز', 'the Almighty'], ['إِلَٰه', 'أ ل ه', 'god, deity']],
      phrase: ['اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ', 'Āyat al-Kursī 2:255', 'Allah — there is no god except Him, the Ever-Living, the Self-Sustaining.', ['اللَّهُ', 'لَا', 'إِلَٰهَ', 'إِلَّا', 'هُوَ', 'الْحَيُّ', 'الْقَيُّومُ']],
      text: { src: '2:255 · 2:137 · 2:218', lines: [
        ['', 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ', 'Allah — there is no god except Him, the Ever-Living, the Self-Sustaining.'],
        ['', 'وَهُوَ السَّمِيعُ الْعَلِيمُ', 'And He is the All-Hearing, the All-Knowing.'],
        ['', 'وَاللَّهُ غَفُورٌ رَحِيمٌ', 'And Allah is Forgiving, Merciful.']],
        q: [['Which names are in 2:255?', 'The Ever-Living, the Self-Sustaining', 'The Wise, the Almighty', 'The Forgiving, the Merciful'], ['What does السَّمِيع mean?', 'The All-Hearing', 'The All-Seeing', 'The Wise']] } },

    { title: 'Reading hadith',
      notes: [
        ['p', 'A hadith has two parts: the chain of narrators (الْإِسْنَاد) and the text (الْمَتْن).'],
        ['p', 'Phrases you will meet in every hadith book:'],
        ['ex', 'عَنْ أَبِي هُرَيْرَةَ', '—', 'from Abū Hurayrah'], ['ex', 'حَدَّثَنَا', 'ح د ث', '(so-and-so) narrated to us'],
        ['ex', 'رَوَاهُ الْبُخَارِيُّ', 'ر و ي', 'narrated by al-Bukhārī'], ['ex', 'مُتَّفَقٌ عَلَيْهِ', 'و ف ق', 'agreed upon (al-Bukhārī and Muslim)'],
      ],
      words: [['حَدِيث', 'ح د ث', 'hadith; speech'], ['حَدَّثَنَا', 'ح د ث', 'he narrated to us'], ['سَمِعْتُ', 'س م ع', 'I heard'], ['يَقُولُ', 'ق و ل', 'he says'],
        ['رَسُولُ اللَّهِ', 'ر س ل', 'the Messenger of Allah'], ['صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ', 'ص ل و', 'may Allah send blessings and peace upon him'],
        ['رَضِيَ اللَّهُ عَنْهُ', 'ر ض ي', 'may Allah be pleased with him'], ['رَوَاهُ', 'ر و ي', 'he narrated it']],
      phrase: ['قَالَ رَسُولُ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ', 'in every hadith book', 'The Messenger of Allah ﷺ said…', ['قَالَ', 'رَسُولُ', 'اللَّهِ', 'صَلَّى', 'اللَّهُ', 'عَلَيْهِ', 'وَسَلَّمَ']],
      text: { src: 'al-Nawawī’s Forty Hadith, 1', lines: [
        ['', 'عَنْ عُمَرَ بْنِ الْخَطَّابِ رَضِيَ اللَّهُ عَنْهُ قَالَ', 'From ʿUmar ibn al-Khaṭṭāb, may Allah be pleased with him, who said:'],
        ['', 'سَمِعْتُ رَسُولَ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ يَقُولُ', 'I heard the Messenger of Allah ﷺ say:'],
        ['', 'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ', 'Actions are only by intentions.']],
        x: { عُمَرَ: ['—', 'ʿUmar'], بْنِ: ['ب ن ي', 'son of'], الْخَطَّابِ: ['—', 'al-Khaṭṭāb'], رَضِيَ: ['ر ض ي', 'was pleased'], عَنْهُ: ['عَنْ + هُ', 'with him'], صَلَّى: ['ص ل و', 'sent blessings'],
          عَلَيْهِ: ['عَلَى + هِ', 'upon him'], وَسَلَّمَ: ['س ل م', 'and granted peace'], إِنَّمَا: ['—', 'only'], الْأَعْمَالُ: ['ع م ل', 'deeds'], بِالنِّيَّاتِ: ['ن و ي', 'by intentions'] },
        q: [['Who narrated this hadith?', 'ʿUmar ibn al-Khaṭṭāb', 'Abū Hurayrah', 'ʿĀʾisha'], ['What does سَمِعْتُ mean?', 'I heard', 'I said', 'I wrote']] } },

    { title: 'Rulings in fiqh',
      notes: [
        ['p', 'Fiqh books place every act under one of five rulings (الْأَحْكَامُ الْخَمْسَة):'],
        ['ex', 'وَاجِب / فَرْض', 'obligatory', 'must be done'], ['ex', 'مُسْتَحَبّ / سُنَّة', 'recommended', 'rewarded, not required'],
        ['ex', 'مُبَاح', 'permissible', 'neutral'], ['ex', 'مَكْرُوه', 'disliked', 'better avoided'], ['ex', 'حَرَام', 'forbidden', 'must be avoided'],
        ['p', 'سُنَّة also means the whole way of the Prophet ﷺ — the context tells you which.'],
      ],
      words: [['حُكْم', 'ح ك م', 'ruling'], ['فَرْض', 'ف ر ض', 'obligation'], ['وَاجِب', 'و ج ب', 'obligatory'], ['سُنَّة', 'س ن ن', 'Sunnah; recommended act'],
        ['مُسْتَحَبّ', 'ح ب ب', 'recommended'], ['مَكْرُوه', 'ك ر ه', 'disliked'], ['حَرَام', 'ح ر م', 'forbidden'], ['حَلَال', 'ح ل ل', 'permitted, lawful']],
      phrase: ['الْحَلَالُ بَيِّنٌ وَالْحَرَامُ بَيِّنٌ', 'al-Bukhārī 52', 'The lawful is clear and the unlawful is clear.', ['الْحَلَالُ', 'بَيِّنٌ', 'وَالْحَرَامُ', 'بَيِّنٌ']],
      text: { src: 'al-Bukhārī 52', lines: [
        ['', 'الْحَلَالُ بَيِّنٌ وَالْحَرَامُ بَيِّنٌ', 'The lawful is clear and the unlawful is clear,'],
        ['', 'وَبَيْنَهُمَا مُشَبَّهَاتٌ', 'and between them are doubtful matters'],
        ['', 'لَا يَعْلَمُهَا كَثِيرٌ مِنَ النَّاسِ', 'which many people do not know.']],
        x: { بَيِّنٌ: ['ب ي ن', 'clear'], وَبَيْنَهُمَا: ['ب ي ن', 'and between them'], مُشَبَّهَاتٌ: ['ش ب ه', 'doubtful matters'], يَعْلَمُهَا: ['ع ل م', 'knows them'], كَثِيرٌ: ['ك ث ر', 'many'] },
        q: [['What lies between the lawful and the unlawful?', 'Doubtful matters', 'Nothing', 'The Sunnah'], ['Who knows the doubtful matters?', 'Not many people', 'Everyone', 'No one at all']] } },

    { title: 'Islamic books',
      notes: [
        ['p', 'Classical books are built like this: كِتَاب (book) → بَاب (chapter) → فَصْل (section) → مَسْأَلَة (issue).'],
        ['p', 'Scholars give each issue with its evidence and the opinions about it:'],
        ['ex', 'وَالدَّلِيلُ عَلَى ذَٰلِكَ', 'د ل ل', 'and the evidence for this is'], ['ex', 'اخْتَلَفَ الْعُلَمَاءُ', 'خ ل ف', 'the scholars differed'],
        ['ex', 'وَالرَّاجِحُ', 'ر ج ح', 'and the stronger opinion is'],
      ],
      words: [['كِتَاب', 'ك ت ب', 'book (also: a part of a book)'], ['بَاب', 'ب و ب', 'chapter'], ['فَصْل', 'ف ص ل', 'section'], ['مَسْأَلَة', 'س أ ل', 'issue, question'],
        ['دَلِيل', 'د ل ل', 'evidence'], ['قَوْل', 'ق و ل', 'saying; opinion'], ['فِقْه', 'ف ق ه', 'understanding; jurisprudence'], ['فَضْل', 'ف ض ل', 'virtue, merit']],
      phrase: ['بَابُ فَضْلِ الْعِلْمِ', 'al-Bukhārī, Book of Knowledge', 'Chapter: the virtue of knowledge.', ['بَابُ', 'فَضْلِ', 'الْعِلْمِ']],
      text: { src: 'al-Bukhārī, Book of Knowledge · 71', lines: [
        ['', 'بَابُ فَضْلِ الْعِلْمِ', 'Chapter: the virtue of knowledge.'],
        ['', 'مَنْ يُرِدِ اللَّهُ بِهِ خَيْرًا يُفَقِّهْهُ فِي الدِّينِ', 'Whoever Allah wants good for, He gives him understanding of the religion.']],
        x: { مَنْ: ['—', 'whoever'], يُرِدِ: ['ر و د', 'wants'], بِهِ: ['بِـ + هِ', 'for him'], يُفَقِّهْهُ: ['ف ق ه', 'He gives him understanding'] },
        q: [['What is the chapter about?', 'The virtue of knowledge', 'Prayer', 'Fasting'], ['What does Allah give to those He wants good for?', 'Understanding of the religion', 'Wealth', 'A long life']] } },

    { title: 'Coming and going',
      notes: [
        ['p', 'فِي سَبِيلِ اللَّهِ — “in the way of Allah” — covers every good effort for His sake.'],
        ['p', 'Masculine plural ـُونَ / ـِينَ: رَاجِع → رَاجِعُونَ, مُؤْمِن → مُؤْمِنُونَ / مُؤْمِنِينَ.'],
        ['ex', 'فِي سَبِيلِ اللَّهِ', 'س ب ل', 'in the way of Allah'],
      ],
      words: [['جَاءَ', 'ج ي أ', 'he came'], ['ذَهَبَ', 'ذ ه ب', 'he went'], ['رَجَعَ', 'ر ج ع', 'he returned'], ['دَخَلَ', 'د خ ل', 'he entered'],
        ['خَرَجَ', 'خ ر ج', 'he went out'], ['سَبِيل', 'س ب ل', 'way, path'], ['طَرِيق', 'ط ر ق', 'road, way'], ['أَرَادَ', 'ر و د', 'he wanted']],
      phrase: ['إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ', 'al-Baqara 2:156', 'Indeed, we belong to Allah and to Him we will return.', ['إِنَّا', 'لِلَّهِ', 'وَإِنَّا', 'إِلَيْهِ', 'رَاجِعُونَ']],
      text: { src: 'Muslim 2699 · 2:156', lines: [
        ['', 'مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا', 'Whoever takes a path seeking knowledge in it,'],
        ['', 'سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ', 'Allah makes easy for him, through it, a path to Paradise.'],
        ['', 'إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ', 'Indeed, we belong to Allah and to Him we will return.']],
        x: { مَنْ: ['—', 'whoever'], سَلَكَ: ['س ل ك', 'takes (a path)'], يَلْتَمِسُ: ['ل م س', 'seeking'], فِيهِ: ['فِي + هِ', 'in it'], سَهَّلَ: ['س ه ل', 'makes easy'], لَهُ: ['لِـ + هُ', 'for him'],
          بِهِ: ['بِـ + هِ', 'through it'], إِنَّا: ['—', 'indeed we'], وَإِنَّا: ['—', 'and indeed we'], إِلَيْهِ: ['إِلَى + هِ', 'to Him'], رَاجِعُونَ: ['ر ج ع', 'returning'] },
        q: [['What does Allah make easy for a seeker of knowledge?', 'A path to Paradise', 'Wealth', 'Fame'], ['What do we say at a calamity (2:156)?', 'We belong to Allah and to Him we return', 'All praise is for Allah', 'In the name of Allah']] } },

    { title: 'Mercy and forgiveness',
      notes: [
        ['p', 'Pattern اسْتَفْعَلَ means asking for something: غَفَرَ (forgive) → اسْتَغْفَرَ (ask for forgiveness); عَانَ (help) → اسْتَعَانَ (ask for help) — remember نَسْتَعِينُ in al-Fātiḥa.'],
        ['ex', 'أَسْتَغْفِرُ اللَّهَ', 'غ ف ر', 'I ask Allah for forgiveness'],
      ],
      words: [['غَفَرَ', 'غ ف ر', 'he forgave'], ['مَغْفِرَة', 'غ ف ر', 'forgiveness'], ['تَابَ', 'ت و ب', 'he repented'], ['تَوْبَة', 'ت و ب', 'repentance'],
        ['ذَنْب', 'ذ ن ب', 'sin'], ['رَحْمَة', 'ر ح م', 'mercy'], ['اسْتَغْفِرُوا', 'غ ف ر', 'ask forgiveness!'], ['جَمِيعًا', 'ج م ع', 'all together']],
      phrase: ['إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا', 'al-Zumar 39:53', 'Indeed, Allah forgives all sins.', ['إِنَّ', 'اللَّهَ', 'يَغْفِرُ', 'الذُّنُوبَ', 'جَمِيعًا']],
      text: { src: 'al-Zumar 39:53', lines: [
        ['', 'قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنْفُسِهِمْ', 'Say: O My servants who have transgressed against themselves,'],
        ['', 'لَا تَقْنَطُوا مِنْ رَحْمَةِ اللَّهِ', 'do not despair of the mercy of Allah.'],
        ['', 'إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا', 'Indeed, Allah forgives all sins.']],
        x: { يَا: ['—', 'O (calling)'], عِبَادِيَ: ['ع ب د', 'My servants'], أَسْرَفُوا: ['س ر ف', 'transgressed'], أَنْفُسِهِمْ: ['ن ف س', 'themselves'], تَقْنَطُوا: ['ق ن ط', 'despair'],
          يَغْفِرُ: ['غ ف ر', 'forgives'], الذُّنُوبَ: ['ذ ن ب', 'sins'] },
        q: [['What should we not despair of?', 'The mercy of Allah', 'This world', 'Our own deeds'], ['Which sins can Allah forgive?', 'All sins', 'Only small sins', 'None']] } },
  ];

  const course = L.flatMap((l, i) => [{
    kind: 'words', title: l.title, notes: l.notes,
    dialogue: { ...l.text, lines: l.text.lines, x: l.text.x || {} },
    items: [
      ...l.words.map(([hz, py, en, hint]) => ({ id: 'ar:' + hz, kind: 'word', hz, py, en, hint: hint || null })),
      { id: 'ar:s:' + l.phrase[0], kind: 'sentence', hz: l.phrase[0], py: l.phrase[1], en: l.phrase[2], words: l.phrase[3] },
    ],
  }, ...((i + 1) % 5 === 0 ? [{ kind: 'test', title: 'Test', notes: [], items: [] }] : [])]);
  course.forEach((l, n) => l.items.forEach((it) => { it.lesson = n; }));
  window.MIFTAH_AR = { course, TONES: {}, PAIRS: [], TRAD: {} };
})();
