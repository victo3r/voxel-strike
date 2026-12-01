// zombie models: every kind its own shape, pixel boxes drawn at their real size (16 pixels to the metre, like you), painted on one sheet a kind
const ZU = 1 / 16;
const ZPAL = { g: [104, 150, 88], h: [76, 118, 70], i: [130, 174, 106], x: [122, 96, 66], k: [22, 24, 22], w: [236, 238, 216], r: [200, 40, 32], R: [116, 24, 24], b: [226, 218, 192], c: [176, 166, 140], m: [46, 26, 28], t: [222, 212, 176],
  s: [58, 142, 160], d: [40, 108, 126], l: [86, 170, 186], p: [56, 58, 132], q: [40, 42, 100], o: [44, 38, 34], a: [52, 58, 40], n: [118, 122, 130], N: [80, 84, 92], u: [146, 88, 52], y: [196, 244, 84], Y: [120, 176, 44], v: [216, 136, 255], V: [150, 74, 212], e: [255, 84, 44], H: [58, 40, 72], J: [94, 68, 108] };
const zBelt = (P, w) => { P.speck('q', 8); P(0, 2, 'N', w, 1); P(0, 3, 'n', w, 3); P(0, 6, 'N', w, 1); };
const zComb = (P, w, h) => { P.speck('J', w * h >> 3); for (let y = 1, r = 0; y < h - 2; y += 3, r++) for (let x = 1 + (r & 1); x < w - 2; x += 3) { P(x, y, 'kkVvJ'[(x * 7 + y * 13) % 5], 2, 2); } }; // rows of cells, some lit
// each kind: its joints, then its boxes in pixels with their faces drawn as rows of letters (or by a painter)
const ZMODELS = {
  walker: {
    vars: [{}, { s: [168, 70, 60], d: [128, 48, 44], l: [196, 98, 84], p: [74, 66, 56], q: [54, 48, 40] }, { s: [196, 184, 128], d: [160, 146, 96], l: [220, 210, 160], p: [60, 78, 60], q: [44, 58, 44] }],
    piv: { head: [0, 21, 0], armL: [-5.5, 20, 0, -1.45], armR: [5.5, 20, 0, -1.2], pivL: [-2, 10, 0], pivR: [2, 10, 0] }, swing: .15, loll: .1,
    boxes: [
      ['g', 8, 11, 5, 0, 15.5, 0, 's', { F: ['slssssss', 'ssssslss', 'sssgdsss', 'ssggbgss', 'ssgRbgds', 'sdgbRgss', 'sssggsss', 'ssssssls', 'sdssssss', 'ssssdsss', 'dsdssdsd'],
        K: ['ssssssss', 'sslsssss', 'ssssssds', 'sssssRRs', 'sdsssRgs', 'ssssssss', 'sssdssss', 'ssssssss', 'slssssss', 'ssssssds', 'sdsdsdss'], S: ['sssss', 'sssds', 'sssss', 'ssgss', 'sssss', 'sdsss', 'sssss', 'ssssl', 'sssss', 'sdsss', 'dsdsd'], T: 'd', B: 'p' }],
      ['head', 8, 8, 8, 0, 4, 0, 'g', { F: ['aaaagaag', 'hggggggi', 'gkkggkkg', 'gkwggrkg', 'ggghhgxg', 'gmmmmmgg', 'hmtmtmgg', 'hhgggghh'], K: ['aaaaaaaa', 'aaagaaaa', 'gaagggag', 'gggggggg', 'ggxxgggg', 'gggxgggh', 'hggggghh', 'hhhgghhh'],
        S: ['gaaaaaaa', 'ggaagaaa', 'gggggaag', 'ghgggggg', 'gggbbggg', 'gggRbggg', 'ggggggxh', 'hhgggghh'], T: ['aaaaaaaa', 'aagaaaaa', 'aaaaagaa', 'aaaaaaaa', 'agaaaaaa', 'aaaabbaa', 'aaaabRaa', 'aagaaaaa'], B: 'h' }],
      ['armL', 3, 10, 3, 0, -5, 0, 'g', { A: ['sss', 'sds', 'dsd', 'ggg', 'ghg', 'ggg', 'gxg', 'ggi', 'hgg', 'hxh'], T: 's', B: 'h' }],
      ['armR', 3, 10, 3, 0, -5, 0, 'g', { A: ['sss', 'sss', 'sds', 'dgd', 'ggg', 'gRg', 'gbg', 'gRg', 'ggh', 'hhh'], T: 's', B: 'h' }],
      ['pivL', 4, 10, 4, 0, -5, 0, 'p', { A: ['pppp', 'pqpp', 'pppp', 'ppqp', 'pppp', 'pppp', 'qppp', 'pppq', 'oooo', 'oooo'], B: 'o' }],
      ['pivR', 4, 10, 4, 0, -5, 0, 'p', { A: ['pppp', 'ppqp', 'pppp', 'qppp', 'pppp', 'pqqp', 'qghq', 'gggh', 'ghgg', 'gggh'], B: 'h' }],
    ],
  },
  // lean and bare, bent forward with its arms trailing
  runner: {
    pal: { g: [124, 150, 104], h: [92, 116, 80], i: [150, 174, 124], s: [204, 84, 46], d: [160, 60, 34] }, vars: [{}, { s: [62, 62, 70], d: [42, 42, 50] }],
    piv: { torso: [0, 9, 0, .3], head: [0, 9, 0, -.15, 'torso'], armL: [-4, 8, 0, .9, 'torso'], armR: [4, 8, 0, .8, 'torso'], pivL: [-1.5, 9, 0], pivR: [1.5, 9, 0] }, swing: .9, loll: .04,
    boxes: [
      ['torso', 6, 9, 4, 0, 4.5, 0, 'g', { F: ['gihgig', 'gggggg', 'hbgbgh', 'gbhbhg', 'hbgbgh', 'ggRggg', 'ghRRgg', 'gggggh', 'hgghgg'], K: ['gggggg', 'ggbggg', 'ghbhgg', 'ggbggg', 'ghbhgg', 'ggbggg', 'gghggg', 'gxgggg', 'hggggh'],
        S: ['gggg', 'gghg', 'gbbg', 'gggg', 'gbbg', 'gggg', 'gxgg', 'gggg', 'hggh'], B: 's' }],
      ['head', 7, 7, 7, 0, 3.5, .5, 'g', { F: ['hgggggh', 'ghhghhg', 'gkkgkkg', 'gkwgwkg', 'ggghggg', 'gmmmmmg', 'hmtmtmh'], K: ['ggggggg', 'ggaaggg', 'gaaaagg', 'ggggggg', 'ggxgggg', 'ggggggh', 'hgggghh'],
        S: ['ggggggg', 'ggggagg', 'ggggggg', 'ghggggg', 'gggxggg', 'ggggggg', 'hhggghh'], T: ['ggagggg', 'gaaaggg', 'ggaaagg', 'ggggagg', 'ggggggg', 'gggaggg', 'ggggggg'], B: 'h' }],
      ['armL', 2, 11, 2, 0, -5.5, 0, 'g', { A: ['gg', 'gh', 'gg', 'gg', 'hg', 'gg', 'gx', 'gg', 'gg', 'hg', 'kk'], B: 'k' }],
      ['armR', 2, 11, 2, 0, -5.5, 0, 'g', { A: ['gg', 'hg', 'gg', 'gR', 'gg', 'gg', 'hg', 'gg', 'xg', 'gh', 'kk'], B: 'k' }],
      ['pivL', 3, 9, 3, 0, -4.5, 0, 'g', { A: ['sss', 'sds', 'dsd', 'ggg', 'ghg', 'ggg', 'ggx', 'hgg', 'hhh'], B: 'h' }],
      ['pivR', 3, 9, 3, 0, -4.5, 0, 'g', { A: ['sss', 'dss', 'sdd', 'gsg', 'ggg', 'hgg', 'ggg', 'ggh', 'hhh'], B: 'h' }],
    ],
  },
  // a wall of a thing: wide shoulders, a head sunk between them, fists like anvils
  brute: {
    pal: { g: [128, 150, 120], h: [96, 116, 92], i: [154, 176, 144], s: [78, 52, 96], d: [56, 36, 72], l: [104, 74, 124], p: [58, 52, 48], q: [42, 38, 36] },
    piv: { head: [0, 32, 2], armL: [-13, 31, 0, -.3], armR: [13, 31, 0, -.3], pivL: [-4, 14, 0], pivR: [4, 14, 0] }, swing: .35, loll: .03,
    boxes: [
      ['g', 14, 8, 8, 0, 18, 0, 's', { F: ['', 'sdsssssssslsss', 'ssssssdsssssss', 'sssssssssssssd', 'nnnnnnnnnnnnnn', 'nNnnnnbbnnnNnn', 'pppppppppppppp', 'ppqpppppppqppp'], K: ['', '', 'sssdssssssssss', '', 'nnnnnnnnnnnnnn', 'nnNnnnnnnnNnnn', 'pppppppppppppp', 'pqppppppppppqp'],
        S: ['', 'ssssdsss', '', '', 'nnnnnnnn', 'nnnNnnnn', 'pppppppp', 'ppqppppp'], B: 'p' }],
      ['g', 20, 11, 10, 0, 27.5, 0, 's', { F: ['gggssssssssssssssggg', 'ggisssslsssssssssghg', 'ghgssssssssdssssssgg', 'gggsssgkgkgkgsssssgg', 'ggssssxxxxxxxsssssgg', 'ggsssdgkgkgkgsssssgg', 'hgssssssssssslssssgg', 'ggsssssssssssssdssgg', 'ggsdssssssssssssssgh', 'ggssssssssssssssssgg', 'hgssssdsssssssslssgh'],
        K: ['gggssssssssssssssggg', 'ggsssssssssssssssghg', 'ghssssssssssdsssssgg', 'ggsssssslsssssssssgg', 'ggssssssssssssssssgg', 'hgsssdssssssssssssgg', 'ggssssssssssssRRssgg', 'ggsssssssssssRgRssgh', 'ggssssssssssssssssgg', 'ggsslsssssssssdsssgg', 'hgssssssssssssssssgh'],
        S: ['gggggggggg', 'gghggggigg', 'ggggggxggg', 'gssssssssg', 'gssssssssg', 'gsdsssslsg', 'gssssssssg', 'gssssssssg', 'gsssdssssg', 'gssssssssg', 'gssssssssg'],
        T: ['gggggggggggggggggggg', 'gggssggggggggggssggg', 'gggssggggggggggssggg', 'gggssgggghhggggssggg', 'gggssggghhhhgggssggg', 'gggssggghhhhgggssggg', 'gggssgggghhggggssggg', 'gggssggggggggggssggg', 'gggssggggggggggssggg', 'gggggggggggggggggggg'], B: 's' }],
      ['head', 10, 10, 10, 0, 5, 0, 'g', { F: ['hggggggggh', 'gggigggggg', 'hhhhgghhhh', 'gkrkggkrkg', 'gggghhgggg', 'ggggkkgggg', 'gtggggggtg', 'gtmmmmmmtg', 'hhmtmtmthh', 'hhhhhhhhhh'],
        S: ['gggggggggh', 'gggggggggg', 'hhgggggggg', 'gggggkkggg', 'ggggggkggg', 'gggggggggg', 'gggggxgggg', 'gggggggggh', 'hhgggggghh', 'hhhhhhhhhh'], K: ['gggggggggg', 'ggggxggggg', 'gggggggggg', 'gggkgkgkgg', 'gggggggggg', 'ggggggiggg', 'gggggggggg', 'hggggggggh', 'hhgggggghh', 'hhhhhhhhhh'],
        T: ['gggggggggg', 'gggggggggg', 'ggkgggkggg', 'gggkgkgggg', 'ggggkggggg', 'gggkgkgggg', 'ggkgggkggg', 'gggggggggg', 'gggggggggg', 'gggggggggg'], B: 'h' }],
      ...['armL', 'armR'].flatMap(a => [[a, 6, 16, 6, 0, -8, 0, 'g', { A: ['gggggg', 'gigggg', 'gggghg', 'gggggg', 'ghgggg', 'ggggxg', 'gggggg', 'gggigg', 'gggggg', 'ghgggg', 'gggggg', 'ggxxgg', 'gggggh', 'gigggg', 'hggggg', 'hhgghh'] }],
        [a, 8, 7, 8, 0, -19.5, 0, 'h', { A: ['hhhhhhhh', 'hghhghhg', 'hhhhhhhh', 'hkhkhkhk', 'hhhhhhhh', 'hgghhggh', 'hhhhhhhh'], B: ['hhhhhhhh', 'hkhkhkhk', 'hkhkhkhk', 'hhhhhhhh', 'hhhhhhhh', 'hhhhhhhh', 'hhhhhhhh', 'hhhhhhhh'] }]]),
      ...['pivL', 'pivR'].map(a => [a, 6, 14, 6, 0, -7, 0, 'p', { A: ['pppppp', 'pqpppp', 'ppppqp', 'pppppp', 'ppqppp', 'pppppp', 'pppppq', 'qppppp', 'pppqpp', 'pppppp', 'qpqppq', 'oooooo', 'oooooo', 'oooooo'], B: 'o' }]),
    ],
  },
  // round in a padded hazard jacket and a hard hat, a gauge and a warning lamp on its front, a red tank strapped on behind
  exploder: {
    pal: { g: [140, 166, 100], h: [108, 132, 76], i: [168, 192, 124], s: [226, 188, 44], d: [178, 142, 28], l: [244, 214, 92], p: [70, 70, 60], q: [52, 52, 44] },
    piv: { head: [0, 20, 0], armL: [-6.5, 20, 0, -1.1, 'g', -.35], armR: [6.5, 20, 0, -1.1, 'g', .35], pivL: [-3, 9, 0], pivR: [3, 9, 0] }, swing: .2, loll: .06,
    boxes: [
      ['g', 12, 9, 9, 0, 13.5, 0, 's', { F: ['sslsssssdsss', '', '', 'kkskkskkskks', 'kskkskkskksk', '', 'sdssssssssss', 'ssssssssdsss', 'pppppppppppp'], K: ['', 'sssdssssssss', '', 'kkskkskkskks', 'kskkskkskksk', '', 'sdssssssssss', '', 'pppppppppppp'],
        S: ['sslssssss', 'sssssssds', '', 'kskkskksk', 'skkskkskk', '', 'sdsssssss', 'sssssssls', 'ppppppppp'], B: 'p' }],
      ['g', 10, 3, 7, 0, 19.5, 0, 's', { F: ['ssssggssss', 'sdssgissls', 'ssssssssss'], K: ['ssssssssss', 'sslsssssds', 'ssssssssss'], S: ['sssssss', 'sdsssls', 'sssssss'], T: 'd' }],
      ['g', 10, 9, 1, 0, 13.5, 5, 's', { F: ['ssssssssss', 'ssslssssss', 'ssssssssss', 'kskkskkskk', 'skkskkskks', 'ssssssssss', 'ssssssdsss', 'ssssssssss', 'ppsssssspp'], S: ['s', 's', 's', 'k', 'k', 's', 's', 's', 'p'], B: 'p' }],
      ['g', 8, 7, 1, 0, 13.5, 6, 'n', { F: ['nnnnnNNn', 'nwwwnNNn', 'wwwrwnnn', 'wwrwwnnn', 'wwwwwnnn', 'nwwwnnnn', 'nNnnnnNn'], S: ['N', 'n', 'n', 'n', 'n', 'n', 'N'] }],
      ['g', 2, 2, 1, 2, 16, 7, 'e', {}, 'glow'],
      ['head', 8, 8, 8, 0, 4, 0, 'g', { F: ['hgggggih', 'gggggggg', 'gkkggkkg', 'gkwggwkg', 'gggghggg', 'ggmmmmgg', 'ggmtmtgg', 'hggggggh'], S: ['gggggggg', 'gggggggg', 'gggggggg', 'ghgggggg', 'gggggggg', 'gggggggg', 'gggggggh', 'hhgggghh'],
        K: ['gggggggg', 'gggggggg', 'gggggggg', 'ggghgggg', 'gggggggg', 'ggggghgg', 'hggggggh', 'hhhgghhh'], B: 'h' }],
      ['head', 10, 1, 10, 0, 8.5, 0, 's', { A: ['dddddddddd'], B: 'd' }], ['head', 8, 3, 8, 0, 10.5, 0, 's', { A: ['slssssss', 'ssssssss', 'dsssssds'], T: ['ssslssss', 'ssslssss', 'ssslssss', 'ssslssss', 'ssslssss', 'ssslssss', 'ssslssss', 'ssslssss'] }],
      ...['armL', 'armR'].map(a => [a, 3, 8, 3, 0, -4, 0, 'g', { A: ['sss', 'sds', 'sss', 'ggg', 'ggg', 'ghg', 'hgg', 'hhh'], T: 's', B: 'h' }]),
      ...['pivL', 'pivR'].map(a => [a, 4, 9, 4, 0, -4.5, 0, 'p', { A: ['pppp', 'pqpp', 'pppp', 'ppqp', 'pppp', 'qppp', 'pppp', 'oooo', 'oooo'], B: 'o' }]),
      ['g', 6, 9, 4, 0, 14.5, -6.5, 'r', { K: ['nnnnnn', 'rrrrrr', 'rRrrrr', 'rrkkrr', 'rkyykr', 'rkyykr', 'rrkkrr', 'rrrrRr', 'nnnnnn'], S: ['nnnn', 'rrrr', 'rrrR', 'rrrr', 'rrrr', 'rRrr', 'rrrr', 'rrrr', 'nnnn'], T: 'n', B: 'n' }, 'tank'],
    ],
  },
  // tall and thin on a long neck, its cheeks puffed out round a mouthful, green down its chin and its shirt
  spitter: {
    pal: { g: [152, 170, 150], h: [114, 132, 116], i: [182, 198, 178], s: [122, 62, 150], d: [92, 44, 116], l: [150, 88, 178], p: [52, 48, 60], q: [38, 34, 46] },
    piv: { head: [0, 23, 0], armL: [-5.5, 21, 0, -.5], armR: [5.5, 21, 0, -.35], pivL: [-2, 11, 0], pivR: [2, 11, 0] }, swing: .25, loll: .07,
    boxes: [
      ['g', 8, 11, 5, 0, 16.5, 0, 's', { F: ['ssssssss', 'sslsssss', 'sssyssss', 'sssYssss', 'ssssssss', 'sdssssys', 'ssssssss', 'sssslsss', 'ssssssss', 'sssssdss', 'dsdssdsd'],
        K: ['ssssssss', 'sssdssss', 'ssssssss', 'ssssssss', 'sslsssss', 'ssssssss', 'ssssssss', 'sdssssss', 'ssssssls', 'ssssssss', 'sdsdssds'], S: ['sssss', 'sslss', 'sssss', 'sssds', 'sssss', 'sdsss', 'sssss', 'sssss', 'sslss', 'sssss', 'dsdsd'], T: 'd', B: 'p' }],
      ['g', 4, 2, 4, 0, 23, 0, 'g', { A: ['ghgg', 'hggh'] }],
      ['head', 8, 8, 8, 0, 4, 0, 'g', { F: ['hgggggih', 'gggggggg', 'gkkggkkg', 'gkwggwkg', 'gggggggg', 'gggmmggg', 'gggmmygg', 'hgggyggh'], S: ['gggggggg', 'gggggggg', 'gggggggg', 'ghgggggg', 'gggggggg', 'gggggggg', 'gggggggh', 'hhgggghh'],
        K: ['gggggggg', 'ggggxggg', 'gggggggg', 'gggggggg', 'gggggggg', 'gggggggg', 'hggggggh', 'hhhgghhh'], B: 'h' }],
      ['head', 2, 3, 4, -5, 2.5, 2, 'g', { F: ['ig', 'gg', 'gh'], S: ['gigg', 'gggg', 'hggh'] }], ['head', 2, 3, 4, 5, 2.5, 2, 'g', { F: ['gi', 'gg', 'hg'], S: ['gigg', 'gggg', 'hggh'] }],
      ...['armL', 'armR'].map(a => [a, 3, 11, 3, 0, -5.5, 0, 'g', { A: ['sss', 'sds', 'dsd', 'ggg', 'ggg', 'ghg', 'ggg', 'ggg', 'ggg', 'hgg', 'hhh'], T: 's', B: 'h' }]),
      ...['pivL', 'pivR'].map(a => [a, 4, 11, 4, 0, -5.5, 0, 'p', { A: ['pppp', 'pqpp', 'pppp', 'pppp', 'ppqp', 'pppp', 'qppp', 'pppp', 'qpqp', 'gghg', 'hggh'], B: 'h' }]),
    ],
  },
  // the boss: a horned giant in a rusted breastplate, an iron guard bolted over its jaw, a broken shackle on each wrist
  boss: {
    pal: { g: [136, 112, 78], h: [102, 82, 56], i: [164, 140, 98], s: [124, 26, 26], d: [92, 16, 18], l: [156, 44, 40], p: [60, 44, 40], q: [44, 32, 30] },
    piv: { head: [0, 50, 1], armL: [-18.5, 48, 0, -.45], armR: [18.5, 48, 0, -.45], pivL: [-6, 22, 0], pivR: [6, 22, 0] }, swing: .4, loll: .02,
    boxes: [
      ['g', 20, 8, 13, 0, 26, 0, 'p', { A: zBelt, F: (P, w) => { zBelt(P, w); P(8, 2, 'b', 4, 4); P(9, 3, 'k'); P(10, 3, 'k'); P(9, 5, 'k', 2, 1); P(8, 6, 't', 4, 1); }, B: 'q' }],
      ['g', 28, 20, 15, 0, 40, 0, 's', {
        F: (P, w, h) => { P.speck('d', 16); P(11, 0, 'g', 6, 3); P(12, 1, 'h', 4, 1); P(4, 3, 'N', 20, 14); P(5, 4, 'n', 18, 12); for (const [x, y] of [[6, 5], [21, 5], [6, 14], [21, 14], [13, 5], [14, 14]]) P(x, y, 'N');
          for (let i = 0; i < 7; i++) { P(8 + i, 7 + i, 'u'); P(11 + i, 6 + i, 'u'); P(14 + i, 7 + i, 'N'); } P.speck('u', 8); P(5, 0, 'N', 3, 3); P(20, 0, 'N', 3, 3); for (let x = 0; x < w; x += 2) P(x, h - 1, 'd'); },
        K: (P, w, h) => { P.speck('d', 22); P.speck('l', 6); for (let i = 0; i < 18; i++) { P(4 + i, 1 + i, 'N', 2, 1); P(22 - i, 1 + i, 'N', 2, 1); } P(8, 11, 'g', 4, 3); P(9, 12, 'R', 2, 1); for (let x = 1; x < w; x += 2) P(x, h - 1, 'd'); },
        S: (P, w, h) => { P.speck('d', 12); P.speck('l', 4); P(0, 9, 'N', w, 2); for (let x = 0; x < w; x += 2) P(x, h - 1, 'd'); }, T: P => { P.speck('d', 10); P(9, 4, 'g', 10, 8); P(5, 0, 'N', 3, 15); P(20, 0, 'N', 3, 15); }, B: 'd' }],
      ...[-1, 1].flatMap(e => [['g', 11, 6, 13, e * 16.5, 50, 0, 'n', { A: P => { P.speck('N', 8); P.speck('u', 5); P(0, 5, 'N', 13, 1); }, T: P => { P.speck('N', 10); P.speck('u', 6); }, B: 'N' }],
        ['g', 3, 3, 3, e * 17.5, 54.5, .5, 'b', { A: ['bbb', 'bbc', 'ccc'] }], ['g', 1, 3, 1, e * 17.5, 57.5, .5, 'b', {}]]),
      ['head', 18, 18, 18, 0, 9, 0, 'g', {
        F: P => { P.speck('h', 14); P.speck('i', 8); P(2, 4, 'h', 14, 2); P(3, 6, 'k', 5, 3); P(10, 6, 'k', 5, 3); P(4, 7, 'e', 3, 1); P(11, 7, 'e', 3, 1); P(8, 8, 'h', 2, 3); P(8, 11, 'k', 2, 1); for (let i = 0; i < 5; i++) P(12 + (i >> 1), i, 'R');
          P(0, 12, 'N', 18, 6); P(1, 13, 'n', 16, 4); P(3, 14, 'k', 12, 2); for (let x = 4; x < 15; x += 2) P(x, 14, 't', 1, 2); for (const x of [1, 16]) { P(x, 13, 'N'); P(x, 16, 'N'); } },
        S: P => { P.speck('h', 14); P.speck('x', 5); P(11, 7, 'k', 2, 2); P(0, 12, 'N', 11, 6); P(0, 13, 'n', 10, 4); P(8, 14, 'N', 1, 2); P(10, 10, 'N', 8, 2); },
        K: P => { P.speck('h', 16); P.speck('x', 8); P(0, 10, 'N', 18, 2); P(8, 10, 'n', 2, 2); }, T: P => { P.speck('h', 14); P.speck('x', 6); P(5, 6, 'R', 1, 6); P(6, 8, 'R', 3, 1); }, B: 'h' }],
      ['head', 3, 2, 1, -3.5, 10, 9.5, 'e', {}, 'glow'], ['head', 3, 2, 1, 3.5, 10, 9.5, 'e', {}, 'glow'],
      ...[-1, 1].flatMap(e => [['head', 6, 5, 5, e * 12, 12.5, .5, 'b', { F: ['cccccc', 'bbbbbb', 'bbbbbb', 'bbbbbb', 'cccccc'], K: ['cccccc', 'bbbbbb', 'bbbbbb', 'bbbbbb', 'cccccc'], S: ['ccccc', 'bbbbb', 'bbbbb', 'bbbbb', 'ccccc'], B: 'c' }], ['head', 4, 7, 4, e * 14, 18.5, 0, 'b', { A: ['bbbc', 'bbbc', 'bbbc', 'bbbc', 'bbbc', 'bbcc', 'bccc'] }], ['head', 3, 5, 3, e * 14.5, 24.5, .5, 'b', { A: ['bbc', 'bbc', 'bbc', 'bbc', 'bbc'] }], ['head', 2, 3, 2, e * 14, 28.5, 0, 'b', {}]]),
      ...['armL', 'armR'].flatMap(a => [[a, 9, 24, 9, 0, -12, 0, 'g', { A: (P, w) => { P.speck('h', 18); P.speck('i', 8); P(0, 0, 's', w, 4); for (let x = 0; x < w; x += 2) P(x, 4, 's'); P(0, 17, 'N', w, 1); P(0, 18, 'n', w, 3); P(0, 21, 'N', w, 1); P(4, 19, 'N'); }, T: 's' }],
        [a, 11, 10, 11, 0, -29, 0, 'h', { A: (P, w) => { P.speck('g', 12); for (let x = 2; x < w; x += 3) P(x, 6, 'k', 1, 3); }, B: (P, w) => { for (let x = 2; x < w; x += 3) P(x, 0, 'k', 1, 5); } }]]),
      ...['pivL', 'pivR'].map(a => [a, 10, 22, 10, 0, -11, 0, 'p', { A: (P, w) => { P.speck('q', 20); for (let x = 0; x < w; x += 2) P(x, 10, 'q'); P(0, 11, 'N', w, 1); P(0, 12, 'n', w, 6); for (const x of [1, w - 2]) { P(x, 13, 'N'); P(x, 16, 'N'); } P(0, 18, 'N', w, 1); P(0, 19, 'o', w, 3); }, B: 'o' }]),
    ],
  },
  // the hive: a tall queen in the rags of a gown, two lit eyes, a hump of comb behind its shoulders and head with cells alight
  hive: {
    pal: { g: [146, 124, 166], h: [108, 88, 132], i: [176, 156, 194], s: [70, 30, 104], d: [48, 18, 76], l: [98, 52, 134] },
    piv: { head: [0, 44, 0], armL: [-12.5, 42, 0, -1], armR: [12.5, 42, 0, -.85], pivL: [-5, 20, 0], pivR: [5, 20, 0] }, swing: .2, loll: .05,
    boxes: [
      ['g', 18, 9, 12, 0, 24.5, 0, 's', { A: (P, w, h) => { for (let x = 1; x < w; x += 3) P(x, 0, 'd', 1, h); P.speck('l', 8); for (let x = 0; x < w; x += 2) P(x, h - 1, 'd'); }, T: 'd', B: 'd' }],
      ['g', 20, 15, 11, 0, 36.5, 0, 'g', { F: (P, w, h) => { P.speck('h', 8); P(0, 5, 's', w, 10); for (let x = 0; x < w; x += 2) P(x, 4, 's'); for (let x = 2; x < w; x += 4) P(x, 6, 'd', 1, 9); P.speck('l', 8); P(9, 5, 'l', 2, 2); },
        S: (P, w) => { P.speck('h', 6); P(0, 5, 's', w, 10); for (let x = 1; x < w; x += 2) P(x, 4, 's'); P.speck('l', 4); }, K: (P, w) => { P.speck('h', 10); P(0, 5, 's', w, 10); }, B: 'd' }],
      ['g', 26, 20, 8, 0, 40, -9.5, 'H', { A: zComb, T: zComb, B: 'H' }], ['g', 20, 10, 6, 0, 55, -9.5, 'H', { A: zComb, T: zComb }], ['g', 12, 5, 5, 0, 62.5, -9, 'H', { A: zComb, T: zComb }],
      ['g', 2, 2, 1, -5, 44, -14, 'v', {}, 'glow'], ['g', 2, 2, 1, 3, 37, -14, 'v', {}, 'glow'], ['g', 2, 2, 1, 6, 46, -14, 'v', {}, 'glow'], ['g', 2, 2, 1, -2, 33, -14, 'v', {}, 'glow'], ['g', 2, 2, 1, -11, 46, -5, 'v', {}, 'glow'], ['g', 2, 2, 1, 11, 41, -5, 'v', {}, 'glow'], ['g', 2, 2, 1, -8, 57, -6, 'v', {}, 'glow'], ['g', 2, 2, 1, 7, 54, -6, 'v', {}, 'glow'],
      ['head', 16, 16, 16, 0, 8, 0, 'g', {
        F: P => { P.speck('h', 12); P.speck('i', 6); for (const x of [2, 11]) { P(x - 1, 3, 'h', 5, 4); P(x, 4, 'v', 3, 1); P(x, 5, 'V', 3, 1); } P(7, 7, 'h', 2, 2); P(5, 11, 'm', 6, 2); P(6, 11, 't'); P(9, 11, 't'); },
        S: P => { P.speck('h', 12); P.speck('V', 4); }, K: P => { P.speck('h', 12); P.speck('V', 5); }, T: (P, w) => { P.speck('h', 10); P(4, 0, 'H', 9, 5); P(5, 1, 'V', 2, 2); P(9, 1, 'k', 2, 2); }, B: 'h' }],
      ['head', 3, 2, 1, -4.5, 11, 8.5, 'v', { F: ['vvv', 'VVV'] }, 'glow'], ['head', 3, 2, 1, 4.5, 11, 8.5, 'v', { F: ['vvv', 'VVV'] }, 'glow'],
      ...['armL', 'armR'].flatMap(a => [[a, 5, 26, 5, 0, -13, 0, 'g', { A: (P, w) => { P.speck('h', 14); P.speck('V', 6); P(0, 0, 's', w, 2); P(0, 24, 'h', w, 2); }, T: 's', B: 'h' }], [a, 2, 5, 2, -1.5, -28.5, 0, 'b', { A: P => P.speck('c', 3) }], [a, 2, 5, 2, 1.5, -28.5, 0, 'b', { A: P => P.speck('c', 3) }]]),
      ...['pivL', 'pivR'].map(a => [a, 8, 20, 8, 0, -10, 0, 'g', { A: (P, w) => { P.speck('h', 14); P.speck('V', 5); P(0, 0, 's', w, 4); for (let x = 0; x < w; x += 2) P(x, 4, 's', 1, 1 + (x & 2)); P(0, 19, 'h', w, 1); }, B: 'h' }]),
    ],
  },
};
// a kind's sheet and its boxes, joined into one shape a joint: made the first time one walks in, shared by all of them
const zMade = {};
function zModel(type, v = 0) {
  const key = type + v; if (zMade[key]) return zMade[key];
  const M = ZMODELS[type], pal = { ...ZPAL, ...M.pal, ...M.vars?.[v] }, faces = []; let seed = 99 + key.length * 7919;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  M.boxes.forEach(([, w, h, d], bi) => [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]].forEach(([fw, fh], f) => faces.push({ bi, f, w: fw, h: fh })));
  let W = 32, H = 32, x = 0, y = 0, row = 0; const area = faces.reduce((s, f) => s + f.w * f.h, 0);
  while (W < Math.max(...faces.map(f => f.w)) || W * W < area * 1.3) W *= 2;
  for (const f of [...faces].sort((a, b) => b.h - a.h)) { if (x + f.w > W) { x = 0; y += row; row = 0; } f.x = x; f.y = y; x += f.w; row = Math.max(row, f.h); }
  while (H < y + row) H *= 2;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = `rgb(${pal.g})`; g.fillRect(0, 0, W, H);
  for (const f of faces) {
    const b = M.boxes[f.bi], spec = b[8] || {}, k = 'RLTBFK'[f.f], side = f.f < 2, what = spec[k] ?? (side ? spec.S : undefined) ?? (f.f === 2 || f.f === 3 ? undefined : spec.A), flip = k === 'L' && spec.L === undefined && spec.S !== undefined;
    const P = (px, py, ch, w = 1, h = 1) => {
      const col = pal[ch]; if (!col) return;
      for (let j = Math.max(0, py); j < Math.min(f.h, py + h); j++) for (let i = Math.max(0, px); i < Math.min(f.w, px + w); i++) { const n = (rnd() - .5) * 10 + 3 - j / f.h * 6; g.fillStyle = `rgb(${col.map(q => Math.max(0, Math.min(255, q + n)) | 0)})`; g.fillRect(f.x + (flip ? f.w - 1 - i : i), f.y + j, 1, 1); } // a little grain, a touch darker lower down
    };
    P.speck = (ch, n) => { for (let q = 0; q < n; q++) P(rnd() * f.w | 0, rnd() * f.h | 0, ch); };
    P(0, 0, typeof what === 'string' ? what : b[7], f.w, f.h);
    if (Array.isArray(what)) { if (what.length > f.h || what.some(r => r.length > f.w)) console.warn('zombie model: rows too big for a face', type, f.bi, k); what.forEach((r, j) => { for (let i = 0; i < r.length; i++) P(i, j, r[i]); }); }
    else if (typeof what === 'function') what(P, f.w, f.h);
  }
  const tex = new THREE.CanvasTexture(c); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestMipmapLinearFilter; tex.colorSpace = THREE.SRGBColorSpace;
  const sets = {};
  M.boxes.forEach(([par, w, h, d, bx, by, bz, , , kind = ''], bi) => {
    const S = sets[par + kind] ??= { par, kind, pos: [], nor: [], uv: [], ix: [] }, geo = new THREE.BoxGeometry(w * ZU, h * ZU, d * ZU), A = geo.attributes, v0 = S.pos.length / 3;
    for (let i = 0; i < A.position.count; i++) {
      const F = faces[bi * 6 + (i >> 2)];
      S.pos.push(A.position.getX(i) + bx * ZU, A.position.getY(i) + by * ZU, A.position.getZ(i) + bz * ZU); S.nor.push(A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i));
      S.uv.push((F.x + EPS + A.uv.getX(i) * (F.w - 2 * EPS)) / W, 1 - (F.y + EPS + (1 - A.uv.getY(i)) * (F.h - 2 * EPS)) / H);
    }
    for (const i of geo.index.array) S.ix.push(v0 + i); geo.dispose();
  });
  for (const S of Object.values(sets)) { S.geo = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', S.pos, 3], ['normal', S.nor, 3], ['uv', S.uv, 2]]) S.geo.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); S.geo.setIndex(S.ix); }
  return zMade[key] = { M, tex, sets: Object.values(sets), glow: new THREE.MeshBasicMaterial({ map: tex }) };
}
// one zombie's body under g (which is scaled by `scale`, as the game sizes it): its joints, what can be hit, what flashes
function zBody(type, g, scale) {
  const M = ZMODELS[type], Z = zModel(type, M.vars ? Math.random() * M.vars.length | 0 : 0), inner = new THREE.Group(), piv = { g: inner }; inner.scale.setScalar(1 / scale); g.add(inner);
  for (const [name, [x, y, z, rx = 0, par = 'g', rz = 0]] of Object.entries(M.piv)) { const p = new THREE.Group(); p.position.set(x * ZU, y * ZU, z * ZU); p.rotation.set(rx, 0, rz); piv[par].add(p); piv[name] = p; }
  const mat = lam({ map: Z.tex }), parts = [], mats = [mat]; let tankMat = null, root = null;
  for (const S of Z.sets) {
    const m = new THREE.Mesh(S.geo, S.kind === 'glow' ? Z.glow : S.kind === 'tank' ? (tankMat = lam({ map: Z.tex })) : mat);
    if (S.par === 'head') m.userData.head = true; if (!S.kind && !root) root = m; piv[S.par].add(m); parts.push(m);
  }
  if (tankMat) mats.push(tankMat);
  return { parts, mats, tankMat, root, piv, rest: [M.piv.armL[3] || 0, M.piv.armR[3] || 0], swing: M.swing ?? .2, loll: M.loll ?? 0 };
}
