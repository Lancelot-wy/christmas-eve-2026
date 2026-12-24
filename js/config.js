/* ============================================================
 *  所有文案都在这里，想改什么直接改。
 *  改完文字后运行一次:  python3 tools/build_fonts.py   （重新裁剪字体）
 * ============================================================ */
window.GY = {
  nick: '小桂圆',
  sign: '记得这些瞬间的人',
  dateText: 'Christmas Eve, 2026',

  // 开场（跟在「小桂圆，」后面）
  intro: ['今晚是平安夜。', '有些话，我想让雪替我说。'],

  // 旁白：zh 是中文（每个元素一行），en 是下面那行小小的英文
  say: {
    frost: { zh: ['外面下雪了。', '擦一擦窗上的雾气。'], en: 'Wipe the glass.' },
    stars: { zh: ['先把今晚的星星点亮吧。'], en: 'Light up the stars.' },
    starsDone: { zh: ['它们连在了一起。'], en: 'They found each other.' },
    grow: { zh: ['一棵为你亮着的树。'], en: 'A tree, lit for you.' },
    wind: { zh: ['它还少一点声音。', '替我给八音盒上个发条。'], en: 'Wind the music box.' },
    wound: { zh: ['好了。慢慢看，不着急。'], en: 'Take your time.' },
    rounds: [
      { zh: ['树上有几盏小灯，', '每一盏里，都是我记得的你。'], en: 'Every light holds a moment of you.' },
      { zh: ['往上一点，更亮一些。'], en: 'A little higher, a little brighter.' },
      { zh: ['离星星最近的，', '是我最喜欢的几个瞬间。'], en: 'The ones closest to the star are my favorites.' },
    ],
    top: { zh: ['灯都亮了。', '还差树顶那颗星。'], en: 'One star left. Put it up.' },
    merry: { zh: ['平安夜快乐，', '小桂圆。'], en: 'Merry Christmas Eve.' },
    ring: { zh: ['还有一些你，', '我也不舍得落下。'], en: "And a few more I couldn't leave out." },
    seed: { zh: ['树下有一份礼物。'], en: "There's something under the tree." },
    apple: { zh: ['还有一颗平安果。', '愿你这一年，平平安安。'], en: 'An apple, for a peaceful year.' },
    wish: { zh: ['许个愿吧。', '不用告诉我。'], en: 'Make a wish. Keep it secret.' },
    wished: { zh: ['会实现的。'], en: 'It will come true.' },
    fire: { zh: ['最后，放一场烟花吧。'], en: 'One last thing.' },
    last: { zh: ['这棵树的灯，会一直为你亮着。'], en: 'These lights will stay on for you.' },
  },

  // 十二盏灯：三层，每层四张。每层只需要点一下，四张会自己慢慢放完。
  rounds: [
    [
      { id: 3, cap: 'Winter looks good on you.' },
      { id: 4, cap: 'Quiet suits you.' },
      { id: 6, cap: "Even the cat knows where it's warm." },
      { id: 5, cap: 'An ordinary afternoon, until you smiled.' },
    ],
    [
      { id: 2, cap: 'A windy day. You laughed anyway.' },
      { id: 11, cap: 'The sun always finds you first.' },
      { id: 9, cap: 'You looked back. I still remember.' },
      { id: 10, cap: 'Any corner becomes a scene with you in it.' },
    ],
    [
      { id: 13, cap: "The night was dark. You weren't." },
      { id: 23, cap: 'Lost in thought. I hope it was a happy one.' },
      { id: 12, cap: 'The street got prettier when you walked by.' },
      { id: 1, cap: 'Red looks like Christmas on you.' },
    ],
  ],
  // 树顶星亮起后，从星星里飞出来、绕着树转的一圈照片（想看可以点开，不点也会继续）
  ring: [
    { id: 8, cap: 'Even the desert was gentle with you.' },
    { id: 15, cap: 'A crowd, and then you.' },
    { id: 16, cap: 'Serious looks cute on you.' },
    { id: 17, cap: 'No comment. Too cute.' },
    { id: 21, cap: 'Soft collar, softer smile.' },
    { id: 24, cap: 'City lights, all yours.' },
    { id: 18, cap: 'Bunny ears. Noted.' },
    { id: 19, cap: 'A very pink day.' },
    { id: 25, cap: 'Effortless.' },
    { id: 22, cap: 'Stars, behind those glasses.' },
  ],
  ratio: { 1: .75, 2: .75, 3: .75, 4: 1, 5: 1, 6: .75, 8: 1.666, 9: .889, 10: .75, 11: .75, 12: .749, 13: .75, 15: .75, 16: .75, 17: .75, 18: .563, 19: .75, 21: .562, 22: .75, 23: .75, 24: .75, 25: .733 },
  poster: 1,

  // 信（每个元素是一段）
  letter: [
    '见字如面。',
    '今晚是平安夜。雪落得很慢，像是怕惊动了什么。我想了很久该送你什么，后来觉得，最好的礼物大概不是买来的——于是把这一年里我记得的你，一盏一盏，挂在了这棵树上。',
    '有人说，记得一个人，其实是记得她在光里的样子。冬天裹着毛领的你，风里头发乱了还在笑的你，夜色里安静站着的你。你大概不知道，这些再寻常不过的瞬间，在别人眼里有多亮。',
    '这一年，你一定也走过一些很暗的夜晚吧。那些没说出口的委屈，一个人咽下去的难过，我没能都看见。但如果可以，我想替那些夜晚的你，留一盏灯。',
    '愿你走的每一条路，尽头都有光；愿你遇见的每一场雪，都落得温柔。不必急着长大，也不必总是懂事。世界很大，你慢慢来。',
    '而这棵树会一直在这里。无论什么时候回头，灯都亮着。',
    '平安夜快乐。愿你平安，不止今夜。',
  ],

  // 结尾粒子文字（中文用毛笔体，英文用花体）
  finale: ['岁岁平安', 'Merry Christmas', '小桂圆', '平安喜乐'],
  posterLine: '愿你平安，不止今夜',
};
