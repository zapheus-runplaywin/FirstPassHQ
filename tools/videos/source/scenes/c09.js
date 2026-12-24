SERIES.label = 'For Child Safety Officers'; SERIES.total = 10;
const SCENES = [
  title(9, 'Sharing<br>the post', 'And when an admin<br>acts in it',
    'How several people can share the post, and who stands in when nobody can act.'),
  {
    name: 'Sharing',
    html: hdr('The post', 'Up to 5 people', role('jo')) + body(stack(
      point('5', 'Up to 5 per post', 'each acts exactly as a single holder would', '#F472B6', 0) +
      point('≠', 'Never both posts', 'nobody is a Child Safety Officer and a Complaints Manager', '#FCA5A5', 1) +
      point('✓', 'Adults with a check', 'a guest from outside the club can hold it', '#4ADE80', 2)), 400),
    captions: [
      'A club can name up to 5 Child Safety Officers. Each acts in the post exactly as a single holder would.',
      'Nobody can be both a Child Safety Officer and a Complaints Manager, so a concern about one can always go to the other.',
      'Everyone named must be an approved adult with a current Working With Children Check. A guest with a check can hold the post, such as an independent officer from outside the club.',
    ],
  },
  {
    name: 'Can’t act',
    html: hdr('The post', 'If a check lapses', role('admin')) + body(cso(
      scr(`${back('Club')}<div class="app-h1" style="font-size:36px">Safeguarding</div>
        <div class="lbl">Child Safety Officer <span class="mini">2 of 5</span></div>
        <span class="pill on">Jo ✕</span><span class="pill" style="border:2px solid #E5484D" data-hl="0+0.5:2">Dana · can’t act: no current check ✕</span>
        <div class="lbl">Complaints Manager <span class="mini">1 of 5</span></div><span class="pill on">Robin ✕</span>`)), 400),
    captions: [
      'If a holder’s check lapses or they’re stood down, they stop being shown to members and stop seeing concerns.',
      'On the admins’ **Safeguarding** screen they stay named, marked **can’t act: no current check**, until it’s recorded again or an admin replaces them.',
    ],
  },
  {
    name: 'Acting',
    html: hdr('The post', 'When an admin acts in it', role('admin')) + body(stack(
      point('0', 'Nobody can act', 'none named, or none with a current check', '#E5484D', 0) +
      point('A', 'Admins act in it', 'with the post’s full powers, shown as (acting)', 'var(--app-accent)', 1) +
      point('✓', 'Until someone named can act', 'then acting ends at once', '#4ADE80', 2) +
      point('🚫', 'Never about themselves', 'a concern about you is never shown to you', '#94A3B8', 3)), 400),
    captions: [
      'If nobody named in the post can act, the club is never without one.',
      'Each admin with a current check acts in it, with its full powers. It shows as **Child Safety Officer (acting)** on Today and to members.',
      'Acting ends the moment someone named can act again. Admins keep a to-do to name someone, because the post exists so concerns don’t rest with admins alone.',
      'Acting or not, nobody ever sees a concern about themselves.',
    ],
  },
  end(['Up to 5 people share the post', 'A lapsed check means you can’t act', 'Admins act only while the post is empty'], 'The child safety protections in HQ'),
];
