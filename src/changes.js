// The catalog of chord changes.
//
// Each chord is c(degree, quality, roman, function, source, opts):
//   degree   scale degree of the root, relative to the major scale of the tonic ('5', 'b6', '#4')
//   quality  key into QUALITIES in app.js ('', 'm', '7', 'maj7', 'm7b5', 'dim7', 'Ger6', ...)
//   roman    the label shown
//   function T (tonic), PD (pre-dominant), D (dominant), C (color / chromatic, no fixed function)
//   source   where the chord comes from and why it is spelled the way it is
//   opts     { bass: index of the chord tone in the bass, bars: length in bars,
//              rise: scale degrees in this chord that step up into the next, where the text says so ('4') }
//
// mode is the mode of the tonic: 'major' or 'minor'. Keys and note names are computed, never stored.

const c = (deg, q, rn, fn, src, opts = {}) => ({ deg, q, rn, fn, src, ...opts });

window.CATEGORIES = [
  { id: 'cadence', name: 'Cadences' },
  { id: 'dominant', name: 'Dominant motion' },
  { id: 'sub', name: 'Substitutions' },
  { id: 'borrowed', name: 'Borrowed chords' },
  { id: 'chromatic', name: 'Chromatic pre-dominants' },
  { id: 'mediant', name: 'Chromatic mediants' },
  { id: 'turnaround', name: 'Turnarounds' },
  { id: 'blues', name: 'Blues' },
  { id: 'modal', name: 'Modal & pop progressions' },
  { id: 'line', name: 'Line clichés' },
  { id: 'modulation', name: 'Modulations' },
];

window.CHANGES = [
  // ───────────────────────── Cadences
  {
    id: 'authentic', cat: 'cadence', name: 'Authentic cadence', aka: 'Perfect cadence · V–I or V7–I', mode: 'major',
    summary: 'The strongest way home: the dominant falls a fifth to the tonic.',
    why: 'V7 contains the tritone between 7̂ and 4̂, the most unstable interval in the key. It resolves inward: 7̂ rises a half step to 1̂ and 4̂ falls a half step to 3̂, while the bass falls a fifth from 5̂ to 1̂. Falling-fifth root motion is the strongest motion in tonal harmony, so this is the sound of a full stop. The 7th is optional: a plain V–I is just as much an authentic cadence, with the leading tone alone pulling home; adding 4̂ makes the tritone and the pull stronger, which is why V7 is shown here.',
    chords: [
      c('5', '7', 'V7', 'D', 'Diatonic. Built on 5̂; its 3rd is the leading tone 7̂ and its 7th is 4̂.'),
      c('1', '', 'I', 'T', 'Diatonic tonic, built on 1̂.'),
    ],
  },
  {
    id: 'plagal', cat: 'cadence', name: 'Plagal cadence', aka: 'Amen cadence · IV–I', mode: 'major',
    summary: 'A soft confirmation of home, with no leading tone.',
    why: 'There is no tritone and no leading tone. 1̂ is held as a common tone while 4̂ settles down to 3̂ and 6̂ settles to 5̂. Because nothing is pulled hard toward home, the cadence sounds like an after-the-fact confirmation, the "Amen" sung after a hymn.',
    chords: [
      c('4', '', 'IV', 'PD', 'Diatonic. Built on 4̂ and shares 1̂ with the tonic.'),
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
    ],
    heard: 'The "Amen" at the end of hymns.',
  },
  {
    id: 'minor-plagal', cat: 'cadence', name: 'Minor plagal cadence', aka: 'IV–iv–I', mode: 'major',
    summary: 'A plagal cadence darkened by borrowing the minor iv.',
    why: 'Making IV minor lowers 6̂ to ♭6̂, which sits a half step above 5̂ and sighs down into it. Played IV–iv–I, one voice moves 6̂–♭6̂–5̂ chromatically while 1̂ is held throughout. The result is bittersweet: the music is still in major, but it has briefly felt the shadow of minor.',
    chords: [
      c('4', '', 'IV', 'PD', 'Diatonic IV.'),
      c('4', 'm', 'iv', 'PD', 'Borrowed from the parallel minor: 6̂ is lowered to ♭6̂, the chord\'s 3rd.'),
      c('1', '', 'I', 'T', 'Diatonic tonic. ♭6̂ has fallen to 5̂.'),
    ],
    heard: '"Creep" (Radiohead), I–III–IV–iv.',
  },
  {
    id: 'half', cat: 'cadence', name: 'Half cadence', aka: 'Ending on V', mode: 'major',
    summary: 'A phrase that pauses on the dominant, like a comma.',
    why: 'V contains 7̂, which wants to rise to 1̂, so stopping on V leaves that wish unanswered. The phrase sounds like a question; the next phrase usually answers it with an authentic cadence. Pairs of phrases built this way (half cadence, then authentic cadence) are the antecedent and consequent of a period.',
    chords: [
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
      c('4', '', 'IV', 'PD', 'Diatonic pre-dominant.'),
      c('5', '', 'V', 'D', 'Diatonic dominant: the phrase stops here.'),
    ],
  },
  {
    id: 'phrygian-half', cat: 'cadence', name: 'Phrygian half cadence', aka: 'iv⁶–V in minor', mode: 'minor',
    summary: 'A minor-key half cadence where the bass slides down a half step to 5̂.',
    why: 'With iv in first inversion, the bass is ♭6̂. It falls a half step to 5̂ while the top voice rises from 4̂ to 5̂, so the outer voices converge on the dominant by contrary motion. That half-step descent in the bass echoes the Phrygian mode\'s ♭2̂–1̂, which gives the cadence its name. Baroque composers used it to end slow movements that lead straight into the next.',
    chords: [
      c('4', 'm', 'iv⁶', 'PD', 'Diatonic to minor, in first inversion so ♭6̂ is in the bass.', { bass: 1, rise: ['4'] }),
      c('5', '', 'V', 'D', 'From harmonic minor: 7̂ is raised to make a leading tone.'),
    ],
  },
  {
    id: 'deceptive', cat: 'cadence', name: 'Deceptive cadence', aka: 'Interrupted cadence · V–vi', mode: 'major',
    summary: 'The dominant promises home and lands on the tonic\'s substitute.',
    why: 'The upper voices resolve as if going to I (7̂ rises to 1̂), and vi shares two notes with I (1̂ and 3̂). Only the bass is "wrong": instead of falling to 1̂ it steps up to 6̂. vi is close enough to satisfy the voice leading and different enough to keep the phrase going, so composers use it to extend a phrase before the real cadence.',
    chords: [
      c('5', '7', 'V7', 'D', 'Diatonic dominant.'),
      c('6', 'm', 'vi', 'T', 'Diatonic. The tonic substitute: it shares 1̂ and 3̂ with I.'),
    ],
  },
  {
    id: 'deceptive-bvi', cat: 'cadence', name: 'Deceptive cadence to ♭VI', aka: 'V–♭VI', mode: 'major',
    summary: 'A more dramatic deception that lands on a borrowed chord.',
    why: 'The bass makes the same surprise step up as in V–vi, but only by a half step (5̂–♭6̂), and the chord it lands on is a major chord borrowed from minor. The leading tone still resolves to 1̂, which ♭VI contains, but the darker ♭3̂ and ♭6̂ make the arrival feel like a sudden turn rather than a gentle detour.',
    chords: [
      c('5', '7', 'V7', 'D', 'Diatonic dominant.'),
      c('b6', '', '♭VI', 'T', 'Borrowed from the parallel minor: a major triad on ♭6̂ (♭6̂–1̂–♭3̂).'),
    ],
  },
  {
    id: 'backdoor', cat: 'cadence', name: 'Backdoor cadence', aka: 'iv7–♭VII7–I', mode: 'major',
    summary: 'Approaching home from a whole step below instead of a fifth above.',
    why: 'The usual "front door" is V7 resolving down a fifth. The backdoor dominant ♭VII7 sits a whole step below the tonic and has no leading tone. Instead its ♭6̂ falls to 5̂ by half step while its root ♭7̂ steps up to 1̂; when its 5th is played, 4̂ falls to 3̂ by half step too. Jazz musicians hear iv7–♭VII7 as a ii–V that "should" go to ♭III but comes home to I instead.',
    chords: [
      c('4', 'm7', 'iv7', 'PD', 'Borrowed from the parallel minor (♭6̂ is its 3rd).'),
      c('b7', '7', '♭VII7', 'D', 'Borrowed: built on ♭7̂, from minor/Mixolydian. A dominant substitute that contains 2̂, 4̂ and ♭6̂.'),
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic tonic.'),
    ],
  },
  {
    id: 'cadential64', cat: 'cadence', name: 'Cadential six-four', aka: 'I⁶₄–V–I', mode: 'major',
    summary: 'A tonic chord over the dominant bass that delays and intensifies V.',
    why: 'It is spelled as I but behaves as a decorated V. The bass is already on 5̂; above it, 1̂ and 3̂ are suspensions that fall to 7̂ and 2̂ to become V. The ear hears the dominant arriving in two stages, which makes the final resolution weightier. In classical concertos the orchestra stops on this chord and the soloist plays the cadenza.',
    chords: [
      c('1', '', 'I⁶₄', 'D', 'The tonic triad with 5̂ in the bass; it functions as V with two suspensions.', { bass: 2 }),
      c('5', '7', 'V7', 'D', 'Diatonic dominant: the suspensions have resolved.'),
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
    ],
    heard: 'Before the cadenza in classical concertos.',
  },
  {
    id: 'picardy', cat: 'cadence', name: 'Picardy third', aka: 'Minor piece, major ending', mode: 'minor',
    summary: 'A minor-key piece ends on a major tonic.',
    why: 'The final chord raises ♭3̂ to 3̂, borrowing the tonic from the parallel major. A major triad lines up with the overtone series, so it sounds more stable and final. Renaissance and Baroque musicians heard the minor third as too unsettled to end on, so they brightened the last chord.',
    chords: [
      c('4', 'm', 'iv', 'PD', 'Diatonic to minor.'),
      c('5', '7', 'V7', 'D', 'From harmonic minor (raised 7̂).'),
      c('1', '', 'I', 'T', 'Borrowed from the parallel major: ♭3̂ is raised to 3̂.'),
    ],
    heard: 'The endings of many Bach chorales in minor keys.',
  },
  {
    id: 'aeolian', cat: 'cadence', name: 'Aeolian cadence', aka: '♭VI–♭VII–I', mode: 'major',
    summary: 'Two borrowed major chords climb by whole steps to the tonic.',
    why: 'The bass rises ♭6̂–♭7̂–1̂. ♭VII stands in for the dominant (it holds 2̂ and 4̂) but has ♭7̂ instead of the leading tone, so the arrival is triumphant rather than tightly resolved. The two borrowed chords come from the parallel minor, so the bright major tonic feels like breaking through.',
    chords: [
      c('b6', '', '♭VI', 'PD', 'Borrowed from the parallel minor: major triad on ♭6̂.'),
      c('b7', '', '♭VII', 'D', 'Borrowed from the parallel minor: major triad on ♭7̂.'),
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
    ],
    heard: 'The Super Mario Bros. level-complete fanfare; film and rock finales.',
  },
  {
    id: 'mixolydian', cat: 'cadence', name: 'Mixolydian cadence', aka: '♭VII–I', mode: 'major',
    summary: 'The rock substitute for V–I.',
    why: '♭VII is built on the lowered 7th of the Mixolydian mode. It keeps 2̂ and 4̂, which point toward the tonic, but swaps the leading tone for ♭7̂, so the tonic arrives with open strength instead of a tight pull. The root steps up a whole step instead of falling a fifth.',
    chords: [
      c('b7', '', '♭VII', 'D', 'Borrowed from Mixolydian / parallel minor: a major triad on ♭7̂.'),
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
    ],
  },
  {
    id: 'double-plagal', cat: 'cadence', name: 'Double plagal cadence', aka: '♭VII–IV–I', mode: 'major',
    summary: 'Two plagal moves in a row, each root falling a fourth.',
    why: '♭VII is to IV what IV is to I: each root falls a fourth. Stacking two plagal motions gives a broad, anthemic arrival that never uses a leading tone, a staple of rock codas.',
    chords: [
      c('b7', '', '♭VII', 'PD', 'Borrowed from Mixolydian: major triad on ♭7̂. The "IV of IV".'),
      c('4', '', 'IV', 'PD', 'Diatonic IV.'),
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
    ],
    heard: 'The coda of "Hey Jude" (The Beatles).',
  },
  {
    id: 'leading-tone', cat: 'cadence', name: 'Leading-tone cadence', aka: 'vii°7–i', mode: 'minor',
    summary: 'The diminished seventh on the leading tone resolves home with every voice moving by step.',
    why: 'vii°7 is a V7♭9 without its root. Every one of its notes is a step from a tonic note: 7̂ rises to 1̂, 2̂ moves to 1̂ or ♭3̂, 4̂ falls to ♭3̂, and ♭6̂ falls to 5̂. It contains two tritones, so the tension is high and the release is smooth.',
    chords: [
      c('7', 'dim7', 'vii°7', 'D', 'From harmonic minor: built on the raised 7̂ (7̂–2̂–4̂–♭6̂).'),
      c('1', 'm', 'i', 'T', 'Diatonic minor tonic.'),
    ],
  },

  // ───────────────────────── Dominant motion
  {
    id: 'ii-v-i', cat: 'dominant', name: 'ii–V–I', aka: 'The jazz cadence', mode: 'major',
    summary: 'Pre-dominant, dominant, tonic: the basic phrase of tonal music, with roots falling in fifths.',
    why: 'The roots fall a fifth twice, 2̂→5̂→1̂. ii7 is the pre-dominant (it holds the same notes as IV with an added 6th), so the three chords state the full cycle of function. The guide tones move by half step: the 7th of ii7 (1̂) falls to the 3rd of V7 (7̂), and the 7th of V7 (4̂) falls to the 3rd of I (3̂). That smooth inner line is why the progression is the backbone of jazz.',
    chords: [
      c('2', 'm7', 'ii7', 'PD', 'Diatonic. Built on 2̂; nearly the same notes as IV.'),
      c('5', '7', 'V7', 'D', 'Diatonic dominant.'),
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic tonic.'),
    ],
  },
  {
    id: 'minor-ii-v-i', cat: 'dominant', name: 'Minor ii–V–i', aka: 'ii⌀7–V7♭9–i', mode: 'minor',
    summary: 'The same falling fifths, colored by minor-key notes.',
    why: 'In minor, the ii chord is half-diminished because its 5th is ♭6̂. The dominant takes its leading tone from harmonic minor and keeps ♭6̂ as its ♭9. ♭6̂ sounds in both of the first two chords, which gives the minor cadence its darker, more urgent pull. At the arrival it falls to 5̂, or, into i(add6) as here, it lifts to 6̂, the brighter minor-sixth color jazz players like on the tonic.',
    chords: [
      c('2', 'm7b5', 'ii⌀7', 'PD', 'Diatonic to natural minor: 2̂–4̂–♭6̂–1̂. Its ♭5 is ♭6̂ of the key.'),
      c('5', '7b9', 'V7♭9', 'D', 'From harmonic minor: raised 7̂ is the leading tone; the ♭9 is ♭6̂.'),
      c('1', 'm6', 'i(add6)', 'T', 'Minor tonic; jazz often adds the major 6th (from melodic minor).'),
    ],
  },
  {
    id: 'v-of-v', cat: 'dominant', name: 'Secondary dominant: V7/V', aka: 'II7–V7', mode: 'major',
    summary: 'The dominant of the dominant, giving V a leading tone of its own.',
    why: 'A secondary dominant briefly treats another chord as a temporary tonic. Here 4̂ is raised to ♯4̂, the leading tone of 5̂, turning the diatonic ii into a dominant seventh. The root falls a fifth, so V arrives with the force of a cadence before it resolves home. Into a plain V triad, ♯4̂ rises to 5̂; into V7, as here, it usually slips down a half step to 4̂, the new chord\'s 7th.',
    chords: [
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic tonic.'),
      c('2', '7', 'V7/V', 'D', 'Built on 2̂ with 4̂ raised to ♯4̂, the leading tone of 5̂.'),
      c('5', '7', 'V7', 'D', 'Diatonic dominant, tonicized for a moment.'),
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic tonic.'),
    ],
    heard: 'Bars 3–4 of "Take the A Train" (there II7 passes through ii7 on its way to V7).',
  },
  {
    id: 'v-of-ii', cat: 'dominant', name: 'Secondary dominant: V7/ii', aka: 'VI7–ii7', mode: 'major',
    summary: 'A dominant on 6̂ that leads into ii.',
    why: 'Raising 1̂ to ♯1̂ makes the diatonic vi into a dominant seventh whose 3rd is the leading tone of 2̂. Its root falls a fifth to ii, and the progression usually carries on through V to I, so the borrowed leading tone sets off a chain of falling fifths.',
    chords: [
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic tonic.'),
      c('6', '7', 'V7/ii', 'D', 'Built on 6̂ with ♯1̂ (the leading tone of 2̂) as its 3rd.'),
      c('2', 'm7', 'ii7', 'PD', 'Diatonic, tonicized for a moment.'),
      c('5', '7', 'V7', 'D', 'Diatonic dominant.'),
    ],
  },
  {
    id: 'v-of-iii', cat: 'dominant', name: 'Secondary dominant: V7/iii', aka: 'VII7–iii7', mode: 'major',
    summary: 'A dominant on 7̂ that leads into iii.',
    why: 'Built on 7̂, with ♯2̂ (the leading tone of 3̂) as its 3rd and ♯4̂ as its 5th. It is the most distant secondary dominant in a major key, since two notes are chromatic. iii usually continues to vi or IV, so this chord often opens a longer chain.',
    chords: [
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic tonic.'),
      c('7', '7', 'V7/iii', 'D', 'Built on 7̂ with ♯2̂ and ♯4̂: the leading tone of 3̂ and its 2nd.'),
      c('3', 'm7', 'iii7', 'T', 'Diatonic, tonicized for a moment.'),
    ],
  },
  {
    id: 'v-of-iv', cat: 'dominant', name: 'Secondary dominant: V7/IV', aka: 'I7–IV', mode: 'major',
    summary: 'The tonic itself becomes a dominant pointing to IV.',
    why: 'Adding ♭7̂ to the tonic creates a tritone between 3̂ and ♭7̂. It resolves like any dominant: 3̂ rises to 4̂ and ♭7̂ falls to 6̂ (into IVmaj7, 3̂ can stay as the new chord\'s 7th, as here). The tonic loses its stability at the moment it gains ♭7̂, so the ear is pushed toward IV.',
    chords: [
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic tonic.'),
      c('1', '7', 'V7/IV', 'D', 'The tonic with ♭7̂ added; its 3rd (3̂) is the leading tone of 4̂.'),
      c('4', 'maj7', 'IVmaj7', 'PD', 'Diatonic, tonicized for a moment.'),
    ],
  },
  {
    id: 'v-of-vi', cat: 'dominant', name: 'Secondary dominant: V7/vi', aka: 'III7–vi', mode: 'major',
    summary: 'A dominant on 3̂ that pulls toward the relative minor.',
    why: 'Raising 5̂ to ♯5̂ turns the diatonic iii into a dominant whose 3rd is the leading tone of 6̂. It is the strongest way to reach the relative minor, and in ballads it is the moment the harmony turns melancholy.',
    chords: [
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
      c('3', '7', 'V7/vi', 'D', 'Built on 3̂ with ♯5̂ (the leading tone of 6̂) as its 3rd.'),
      c('6', 'm', 'vi', 'T', 'Diatonic, tonicized for a moment.'),
    ],
    heard: '"Yesterday" (The Beatles).',
  },
  {
    id: 'vii-of-v', cat: 'dominant', name: 'Secondary leading-tone chord', aka: 'vii°7/V · ♯iv°7–V', mode: 'major',
    summary: 'A diminished seventh on ♯4̂ that slides up into V.',
    why: 'Just as vii°7 is a rootless V7♭9, ♯iv°7 is a rootless V7♭9 of V. Its root ♯4̂ is the leading tone of 5̂, and its other notes move by step into the dominant, except one that leaps to V7\'s 7th (4̂). It is the chromatic bass climb 4̂–♯4̂–5̂ in harmony.',
    chords: [
      c('4', 'maj7', 'IVmaj7', 'PD', 'Diatonic IV.'),
      c('#4', 'dim7', 'vii°7/V', 'D', 'Built on ♯4̂, the leading tone of 5̂: ♯4̂–6̂–1̂–♭3̂.'),
      c('5', '7', 'V7', 'D', 'Diatonic dominant.'),
    ],
  },
  {
    id: 'extended', cat: 'dominant', name: 'Extended dominants', aka: 'III7–VI7–II7–V7–I', mode: 'major',
    summary: 'A chain of dominants, each resolving to the next dominant.',
    why: 'Each chord is a secondary dominant of the next, so every arrival is immediately recolored with a ♭7 that turns it into the next dominant. The tonic is delayed for as long as the chain runs, while the steady falling-fifth roots make the eventual arrival feel inevitable.',
    chords: [
      c('3', '7', 'V7/vi', 'D', 'Built on 3̂ with ♯5̂.', { bars: 2 }),
      c('6', '7', 'V7/ii', 'D', 'Built on 6̂ with ♯1̂.', { bars: 2 }),
      c('2', '7', 'V7/V', 'D', 'Built on 2̂ with ♯4̂.', { bars: 2 }),
      c('5', '7', 'V7', 'D', 'Diatonic dominant.', { bars: 2 }),
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic tonic.', { bars: 2 }),
    ],
    heard: 'The bridge of "I Got Rhythm" (rhythm changes); "Sweet Georgia Brown".',
  },
  {
    id: 'ii-v-of-iv', cat: 'dominant', name: 'ii–V to IV', aka: 'v7–I7–IV', mode: 'major',
    summary: 'A secondary dominant preceded by its own ii.',
    why: 'Any secondary dominant can get its own pre-dominant. Treating IV as a temporary tonic, its ii–V is v7–I7. v7 lowers 7̂ to ♭7̂, and I7 adds ♭7̂ to the tonic. The progression is a complete little ii–V–I in the key of IV.',
    chords: [
      c('5', 'm7', 'ii7/IV', 'PD', 'Built on 5̂ with ♭7̂ as its 3rd: the ii of IV.'),
      c('1', '7', 'V7/IV', 'D', 'The tonic with ♭7̂ added: the V of IV.'),
      c('4', 'maj7', 'IVmaj7', 'T', 'Diatonic IV, the temporary tonic.'),
    ],
    heard: 'Bar 4 of a jazz blues, heading into IV.',
  },
  {
    id: 'relative-cycle', cat: 'dominant', name: 'ii–V to the relative minor', aka: 'ii–V–I–IV–vii⌀–III7–vi', mode: 'major',
    summary: 'A major ii–V–I, then a minor ii–V–i into the relative minor, all on falling fifths.',
    why: 'Continuing the falling fifths from I through IV brings the roots to 7̂, where the diatonic chord is already half-diminished: exactly the ii⌀7 of the relative minor. Raising 5̂ to ♯5̂ makes III7 its dominant. One unbroken cycle of fifths therefore contains both a major and a minor cadence.',
    chords: [
      c('2', 'm7', 'ii7', 'PD', 'Diatonic.'),
      c('5', '7', 'V7', 'D', 'Diatonic.'),
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic.'),
      c('4', 'maj7', 'IVmaj7', 'PD', 'Diatonic. The root falls a fifth again.'),
      c('7', 'm7b5', 'vii⌀7', 'PD', 'Diatonic, and also the ii⌀7 of the relative minor.'),
      c('3', '7', 'V7/vi', 'D', 'Built on 3̂ with ♯5̂, the leading tone of 6̂.'),
      c('6', 'm7', 'vi7', 'T', 'Diatonic. The relative minor as a temporary tonic.'),
    ],
    heard: '"Autumn Leaves"; "Fly Me to the Moon" (starting from vi).',
  },

  // ───────────────────────── Substitutions
  {
    id: 'tritone', cat: 'sub', name: 'Tritone substitution', aka: 'ii7–♭II7–I', mode: 'major',
    summary: 'A dominant a tritone away replaces V7, giving a chromatic bass line.',
    why: 'Two dominant sevenths a tritone apart share the same tritone: the 3rd and 7th of V7 (7̂ and 4̂) are the 7th and 3rd of ♭II7. The substitute keeps the essential tension of V7 but puts ♭2̂ in the bass, which slides down a half step to 1̂. The bass line ii–♭II–I becomes chromatic.',
    chords: [
      c('2', 'm7', 'ii7', 'PD', 'Diatonic.'),
      c('b2', '7', '♭II7', 'D', 'Built on ♭2̂, a tritone from 5̂. It shares 4̂ and 7̂ with V7 (7̂ spelled as ♭1̂).'),
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic tonic.'),
    ],
  },
  {
    id: 'related-ii-tritone', cat: 'sub', name: 'Related ii of the tritone sub', aka: '♭vi7–♭II7–I', mode: 'major',
    summary: 'The tritone substitute gets its own ii, so the ii–V of the key a half step up resolves down into I.',
    why: 'If ♭II7 is a dominant, it can have its own ii, which is a minor seventh on ♭6̂. The result is the complete ii–V of ♭II, a tritone away from the usual ii7–V7, which then drops a half step into I.',
    chords: [
      c('b6', 'm7', '♭vi7', 'PD', 'Built on ♭6̂: the ii of ♭II7.'),
      c('b2', '7', '♭II7', 'D', 'Tritone substitute for V7.'),
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic tonic.'),
    ],
  },
  {
    id: 'coltrane', cat: 'sub', name: 'Coltrane changes', aka: 'Giant Steps substitution', mode: 'major',
    summary: 'Three key centers a major third apart, each approached by its own dominant.',
    why: 'The octave is divided into three equal major thirds (I, ♭VI, III). Each center is approached by its own V7, and the cycle takes the place of a plain ii–V–I. Because the three centers are equally spaced, no one of them is favored until the final V7–I settles the key.',
    chords: [
      c('2', 'm7', 'ii7', 'PD', 'Diatonic.'),
      c('b3', '7', 'V7/♭VI', 'D', 'Built on ♭3̂: the dominant of ♭VI.'),
      c('b6', 'maj7', '♭VImaj7', 'T', 'A temporary tonic a major third below I.'),
      c('7', '7', 'V7/III', 'D', 'Built on 7̂: the dominant of III.'),
      c('3', 'maj7', 'IIImaj7', 'T', 'A temporary tonic a major third above I.'),
      c('5', '7', 'V7', 'D', 'Diatonic dominant.'),
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic tonic.'),
    ],
    heard: '"Giant Steps" and "Countdown" (John Coltrane).',
  },
  {
    id: 'dim-passing-up', cat: 'sub', name: 'Ascending passing diminished', aka: 'I–♯i°7–ii7', mode: 'major',
    summary: 'A diminished seventh fills the step between I and ii in the bass.',
    why: 'The bass rises chromatically 1̂–♯1̂–2̂. ♯i°7 is a V7♭9 of ii without its root, so it pulls into ii like a dominant would, with ♯1̂ acting as a leading tone.',
    chords: [
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic tonic.'),
      c('#1', 'dim7', '♯i°7', 'D', 'Built on ♯1̂ (♯1̂–3̂–5̂–♭7̂): a rootless V7♭9 of ii.'),
      c('2', 'm7', 'ii7', 'PD', 'Diatonic.'),
      c('5', '7', 'V7', 'D', 'Diatonic.'),
    ],
  },
  {
    id: 'dim-passing-down', cat: 'sub', name: 'Descending passing diminished', aka: 'iii7–♭iii°7–ii7', mode: 'major',
    summary: 'A diminished seventh fills the step between iii and ii in a falling bass.',
    why: 'The bass falls chromatically 3̂–♭3̂–2̂. Unlike the ascending version, this chord is not a dominant of ii. It works through voice leading alone: every voice moves by half or whole step into ii7.',
    chords: [
      c('3', 'm7', 'iii7', 'T', 'Diatonic. A tonic substitute.'),
      c('b3', 'dim7', '♭iii°7', 'C', 'Built on ♭3̂: a passing chord between 3̂ and 2̂ in the bass.'),
      c('2', 'm7', 'ii7', 'PD', 'Diatonic.'),
      c('5', '7', 'V7', 'D', 'Diatonic.'),
    ],
  },
  {
    id: 'ct-dim', cat: 'sub', name: 'Common-tone diminished', aka: 'I–♯ii°7–I', mode: 'major',
    summary: 'A diminished seventh that decorates the tonic instead of resolving to it.',
    why: 'This chord shares 1̂ with the tonic and is not a dominant of anything. Its other notes are neighbor tones: ♯2̂ rises to 3̂, ♯4̂ rises to 5̂, and 6̂ falls to 5̂. The tonic is briefly shaded and then returns. Ragtime, barbershop and Broadway use it constantly.',
    chords: [
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic tonic.'),
      c('#2', 'dim7', '♯ii°7', 'C', 'Built on ♯2̂ (♯2̂–♯4̂–6̂–1̂). The common tone with I is 1̂.'),
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic tonic.'),
    ],
  },
  {
    id: 'sus-dominant', cat: 'sub', name: 'Suspended dominant', aka: 'V7sus4–V7–I', mode: 'major',
    summary: 'The leading tone is delayed by holding 1̂ over the dominant.',
    why: 'In V7sus4 the 3rd of V (7̂) is replaced by 1̂. It is close to ii7 over 5̂ in the bass, a pre-dominant and dominant at once. When 1̂ finally falls to 7̂ the dominant is complete; modern jazz often skips that step and resolves the sus chord directly for a floating, less pushy cadence.',
    chords: [
      c('5', '7sus4', 'V7sus4', 'D', 'V7 with 1̂ in place of 7̂: in effect ii7 over 5̂.'),
      c('5', '7', 'V7', 'D', 'Diatonic dominant: 1̂ has fallen to 7̂.'),
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic tonic.'),
    ],
  },
  {
    id: 'aug-dominant', cat: 'sub', name: 'Augmented dominant', aka: 'V7♯5–I', mode: 'major',
    summary: 'Raising the 5th of V adds a second leading tone.',
    why: 'Raising 2̂ to ♯2̂ creates a note a half step below 3̂. Now two notes close in on 3̂ by half step, ♯2̂ rising and 4̂ falling, while the leading tone 7̂ stays put as the 7th of Imaj7 (into a plain I chord it rises to 1̂).',
    chords: [
      c('5', '7#5', 'V7♯5', 'D', 'V7 with its 5th raised from 2̂ to ♯2̂, which leans up into 3̂.'),
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic tonic.'),
    ],
  },

  // ───────────────────────── Borrowed chords
  {
    id: 'borrowed-ii-half-dim', cat: 'borrowed', name: 'Borrowed ii⌀7', aka: 'ii⌀7–V7–I in major', mode: 'major',
    summary: 'The minor-key pre-dominant used in a major key.',
    why: 'Taking ♭6̂ from the parallel minor turns the diatonic ii7 half-diminished. ♭6̂ falls a half step to 5̂ as the chord moves to V, a darker and more urgent approach than 6̂ moving to 5̂ by whole step. The arrival in major then feels brighter by contrast.',
    chords: [
      c('2', 'm7b5', 'ii⌀7', 'PD', 'Borrowed from the parallel minor: its ♭5 is ♭6̂.'),
      c('5', '7', 'V7', 'D', 'Diatonic dominant.'),
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic tonic.'),
    ],
  },
  {
    id: 'borrowed-biii', cat: 'borrowed', name: 'Borrowed ♭III', aka: 'I–♭III–IV', mode: 'major',
    summary: 'A major chord on ♭3̂ brings the minor third into a major key.',
    why: '♭III is the relative major of the parallel minor, so it carries ♭3̂ and ♭7̂, two of the "blue" notes. Placed next to the major tonic, the clash between 3̂ and ♭3̂ gives rock and soul a defiant edge. The root then usually steps up to IV.',
    chords: [
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
      c('b3', '', '♭III', 'C', 'Borrowed from the parallel minor: major triad on ♭3̂ (♭3̂–5̂–♭7̂).'),
      c('4', '', 'IV', 'PD', 'Diatonic.'),
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
    ],
  },
  {
    id: 'borrowed-bvi-bvii', cat: 'borrowed', name: 'Borrowed ♭VI and ♭VII', aka: 'I–♭VI–♭VII–I', mode: 'major',
    summary: 'A detour through the parallel minor and back.',
    why: 'Both chords come from the parallel minor. ♭VI acts as a pre-dominant (it holds 1̂ and ♭6̂), ♭VII as a dominant without a leading tone. The bass climbs ♭6̂–♭7̂–1̂, so the return to the major tonic feels like the sun coming out.',
    chords: [
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
      c('b6', '', '♭VI', 'PD', 'Borrowed from the parallel minor: major triad on ♭6̂.'),
      c('b7', '', '♭VII', 'D', 'Borrowed from the parallel minor: major triad on ♭7̂.'),
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
    ],
  },
  {
    id: 'borrowed-iv-minor6', cat: 'borrowed', name: 'Minor iv with added 6th', aka: 'iv(add6)–I', mode: 'major',
    summary: 'The jazz version of the minor plagal cadence.',
    why: 'Adding the 6th to iv puts 2̂ into the chord, so iv(add6) holds both ♭6̂ (falling to 5̂) and 2̂ (falling to 1̂). It overlaps with the backdoor dominant ♭VII7 (they share three notes), which is why iv(add6) resolves to I so convincingly.',
    chords: [
      c('4', 'm6', 'iv(add6)', 'PD', 'Borrowed from the parallel minor, with 2̂ added as the 6th.'),
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic tonic.'),
    ],
  },

  // ───────────────────────── Chromatic pre-dominants
  {
    id: 'neapolitan', cat: 'chromatic', name: 'Neapolitan sixth', aka: '♭II⁶–V–i', mode: 'minor',
    summary: 'A major chord on ♭2̂ used as a pre-dominant.',
    why: 'The chord is a major triad on ♭2̂, usually in first inversion so 4̂ is in the bass, the same bass as iv. That subdominant bass makes it a pre-dominant. When it moves to V, ♭2̂ falls to 7̂ (a diminished third), a characteristic, dramatic melodic gesture.',
    chords: [
      c('b2', '', '♭II⁶', 'PD', 'From the Phrygian mode: major triad on ♭2̂, with 4̂ in the bass.', { bass: 1 }),
      c('5', '7', 'V7', 'D', 'From harmonic minor.'),
      c('1', 'm', 'i', 'T', 'Diatonic minor tonic.'),
    ],
    heard: 'Beethoven, "Moonlight" Sonata, first movement.',
  },
  {
    id: 'italian6', cat: 'chromatic', name: 'Italian augmented sixth', aka: 'It⁺⁶–V', mode: 'minor',
    summary: 'Two chromatic notes squeeze outward onto the dominant.',
    why: 'The chord holds ♭6̂, 1̂ and ♯4̂. ♭6̂ and ♯4̂ form an augmented sixth, which resolves outward by half step to an octave on 5̂: ♭6̂ falls and ♯4̂ rises. It is a pre-dominant with two leading tones aimed at V.',
    chords: [
      c('b6', 'It6', 'It⁺⁶', 'PD', '♭6̂ from minor, ♯4̂ borrowed as the leading tone of 5̂, plus 1̂.'),
      c('5', '', 'V', 'D', 'The dominant: both outer voices arrive on 5̂.'),
      c('1', 'm', 'i', 'T', 'Diatonic minor tonic.'),
    ],
  },
  {
    id: 'german6', cat: 'chromatic', name: 'German augmented sixth', aka: 'Ger⁺⁶–i⁶₄–V', mode: 'minor',
    summary: 'The Italian sixth with ♭3̂ added; it sounds like a dominant seventh on ♭6̂.',
    why: 'Adding ♭3̂ makes the chord sound identical to a dominant seventh on ♭6̂. That is why it is the classical relative of the jazz tritone substitute for V7/V. Moving straight to V would create parallel fifths, so it usually passes through the cadential six-four first.',
    chords: [
      c('b6', 'Ger6', 'Ger⁺⁶', 'PD', '♭6̂, 1̂, ♭3̂ and ♯4̂: sounds like ♭VI7.'),
      c('1', 'm', 'i⁶₄', 'D', 'Cadential six-four: the tonic over 5̂.', { bass: 2 }),
      c('5', '', 'V', 'D', 'The dominant.'),
    ],
  },
  {
    id: 'french6', cat: 'chromatic', name: 'French augmented sixth', aka: 'Fr⁺⁶–V', mode: 'minor',
    summary: 'The Italian sixth with 2̂ added, giving a whole-tone sound.',
    why: 'Adding 2̂ creates a second tritone (2̂–♭6̂) alongside the first (1̂–♯4̂). The four notes all belong to one whole-tone scale, so the chord has a hazy, unresolved color before ♭6̂ and ♯4̂ open out onto 5̂.',
    chords: [
      c('b6', 'Fr6', 'Fr⁺⁶', 'PD', '♭6̂, 1̂, 2̂ and ♯4̂: two tritones.'),
      c('5', '', 'V', 'D', 'The dominant.'),
      c('1', 'm', 'i', 'T', 'Diatonic minor tonic.'),
    ],
  },

  // ───────────────────────── Chromatic mediants
  {
    id: 'mediant-bvi', cat: 'mediant', name: 'Chromatic mediant: I–♭VI', aka: 'Down a major third', mode: 'major',
    summary: 'Two major chords a major third apart, with one note in common.',
    why: 'Chromatic mediants are chords of the same quality whose roots are a third apart. They share one note (here 1̂), and the other two voices move by half step (5̂ to ♭6̂, 3̂ to ♭3̂). They sidestep functional harmony, so they sound like a change of light rather than a step in a progression; film scores use them for wonder and awe.',
    chords: [
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
      c('b6', '', '♭VI', 'C', 'Major triad on ♭6̂. The common tone is 1̂.'),
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
    ],
  },
  {
    id: 'mediant-iii', cat: 'mediant', name: 'Chromatic mediant: I–III', aka: 'Up a major third', mode: 'major',
    summary: 'A major chord a major third up, sharing 3̂.',
    why: 'III holds 3̂ as its root and adds ♯5̂ and 7̂. 5̂ rises a half step to ♯5̂ and 1̂ falls a half step to 7̂. The brightening is sudden and heroic, the sound of film fanfares, and if III gains a 7th it becomes V7/vi.',
    chords: [
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
      c('3', '', 'III', 'C', 'Major triad on 3̂ (3̂–♯5̂–7̂). The common tone is 3̂.'),
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
    ],
  },
  {
    id: 'mediant-biii', cat: 'mediant', name: 'Chromatic mediant: I–♭III', aka: 'Up a minor third', mode: 'major',
    summary: 'A major chord a minor third up, sharing 5̂.',
    why: '♭III holds 5̂ and brings in ♭3̂ and ♭7̂. 3̂ falls to ♭3̂ and 1̂ falls to ♭7̂. The move darkens the color while the shared 5̂ holds it together.',
    chords: [
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
      c('b3', '', '♭III', 'C', 'Major triad on ♭3̂. The common tone is 5̂.'),
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
    ],
  },
  {
    id: 'mediant-vi', cat: 'mediant', name: 'Chromatic mediant: I–VI', aka: 'Down a minor third', mode: 'major',
    summary: 'A major chord a minor third down, sharing 3̂.',
    why: 'VI replaces the diatonic vi with a major chord: 1̂ rises to ♯1̂ and 5̂ rises to 6̂, while 3̂ is shared. If VI gains a 7th it becomes V7/ii; on its own it is a bright lift.',
    chords: [
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
      c('6', '', 'VI', 'C', 'Major triad on 6̂ (6̂–♯1̂–3̂). The common tone is 3̂.'),
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
    ],
  },
  {
    id: 'hexatonic-pole', cat: 'mediant', name: 'Hexatonic pole', aka: 'I–♭vi', mode: 'major',
    summary: 'A major chord to the minor chord a major third below: no notes in common.',
    why: 'Every voice moves by a half step: 1̂ falls to ♭1̂ (the same pitch as 7̂), 3̂ to ♭3̂, 5̂ rises to ♭6̂. The chords share nothing and yet sit as close as possible, which gives the change an uncanny, otherworldly quality. Film composers use it for the supernatural and the sinister.',
    chords: [
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
      c('b6', 'm', '♭vi', 'C', 'Minor triad on ♭6̂. No common tones with I.'),
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
    ],
  },

  // ───────────────────────── Turnarounds
  {
    id: 'i-vi-ii-v', cat: 'turnaround', name: 'I–vi–ii–V', aka: 'The standard turnaround', mode: 'major',
    summary: 'Tonic, tonic substitute, pre-dominant, dominant, then back to the top.',
    why: 'After the first move (down a third to vi, which shares two notes with I), every root falls a fifth. vi keeps the tonic sound while starting the cycle, so the turnaround moves without leaving home, and the final V7 sends the music back to I.',
    chords: [
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic tonic.'),
      c('6', 'm7', 'vi7', 'T', 'Diatonic tonic substitute.'),
      c('2', 'm7', 'ii7', 'PD', 'Diatonic.'),
      c('5', '7', 'V7', 'D', 'Diatonic.'),
    ],
    heard: 'The A section of "I Got Rhythm"; countless standards.',
  },
  {
    id: 'i-vi7-ii-v', cat: 'turnaround', name: 'I–VI7–ii–V', aka: 'Turnaround with V7/ii', mode: 'major',
    summary: 'The standard turnaround with vi made into a secondary dominant.',
    why: 'Raising 1̂ to ♯1̂ turns vi7 into VI7, the dominant of ii. ♯1̂ sits a half step from both 2̂ and 1̂, so the motion toward ii is stronger. Into a ii triad it rises to 2̂; into ii7, as here, it usually slips down to 1̂, the 7th of ii7, a chromatic line in an inner voice.',
    chords: [
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic tonic.'),
      c('6', '7', 'V7/ii', 'D', 'Built on 6̂ with ♯1̂.'),
      c('2', 'm7', 'ii7', 'PD', 'Diatonic.'),
      c('5', '7', 'V7', 'D', 'Diatonic.'),
    ],
  },
  {
    id: 'iii-vi-ii-v', cat: 'turnaround', name: 'iii–vi–ii–V', aka: 'Four falling fifths', mode: 'major',
    summary: 'The turnaround starting on iii, a tonic substitute.',
    why: 'iii shares 3̂, 5̂ and 7̂ with Imaj7, so it can stand in for the tonic. Starting there makes every root move a falling fifth: 3̂–6̂–2̂–5̂ and on to 1̂, four fifths in a row, all diatonic.',
    chords: [
      c('3', 'm7', 'iii7', 'T', 'Diatonic tonic substitute.'),
      c('6', 'm7', 'vi7', 'T', 'Diatonic.'),
      c('2', 'm7', 'ii7', 'PD', 'Diatonic.'),
      c('5', '7', 'V7', 'D', 'Diatonic.'),
    ],
  },
  {
    id: 'tritone-turnaround', cat: 'turnaround', name: 'Tritone-sub turnaround', aka: 'I–♭III7–ii–♭II7', mode: 'major',
    summary: 'Both dominants of I–VI7–ii–V7 replaced by their tritone substitutes.',
    why: '♭III7 substitutes for VI7 (the V of ii) and ♭II7 substitutes for V7. Each substitute keeps the original tritone, and after a leap up to ♭3̂ the bass descends chromatically: ♭3̂–2̂–♭2̂–1̂.',
    chords: [
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic tonic.'),
      c('b3', '7', '♭III7', 'D', 'Tritone substitute for V7/ii.'),
      c('2', 'm7', 'ii7', 'PD', 'Diatonic.'),
      c('b2', '7', '♭II7', 'D', 'Tritone substitute for V7.'),
    ],
  },
  {
    id: 'dameron', cat: 'turnaround', name: 'Tadd Dameron turnaround', aka: 'I–♭III–♭VI–♭II', mode: 'major',
    summary: 'All the dominants are tritone-substituted and recolored as major sevenths.',
    why: 'Start from I–VI7–II7–V7 and replace each dominant with the chord a tritone away: VI7 becomes ♭III, II7 becomes ♭VI, V7 becomes ♭II. Recoloring them as major sevenths removes the dominant tension, leaving a lush descending line of roots a fifth apart that slides into I by half step.',
    chords: [
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic tonic.'),
      c('b3', 'maj7', '♭IIImaj7', 'C', 'Built on ♭3̂: stands in for VI7 (a tritone away).'),
      c('b6', 'maj7', '♭VImaj7', 'C', 'Built on ♭6̂: stands in for II7.'),
      c('b2', 'maj7', '♭IImaj7', 'D', 'Built on ♭2̂: stands in for V7.'),
    ],
    heard: '"Lady Bird" (Tadd Dameron).',
  },

  // ───────────────────────── Blues
  {
    id: 'twelve-bar', cat: 'blues', name: '12-bar blues', aka: 'I7–IV7–I7–V7–IV7–I7', mode: 'major',
    summary: 'All three primary chords become dominant sevenths, and none of them needs to resolve.',
    why: 'The ♭7 of I7 is ♭7̂ and the ♭7 of IV7 is ♭3̂: the blue notes of the minor pentatonic melody. Making every chord a dominant seventh lets the harmony absorb that melody instead of clashing with it. These dominants are stable colors, not tensions, and the form itself (4 bars of I, 2 of IV, 2 of I, then V–IV–I–V) supplies the sense of motion.',
    chords: [
      c('1', '7', 'I7', 'T', 'The tonic with ♭7̂ added, the first blue note.', { bars: 4 }),
      c('4', '7', 'IV7', 'PD', 'IV with ♭3̂ added as its 7th, the second blue note.', { bars: 2 }),
      c('1', '7', 'I7', 'T', 'Tonic.', { bars: 2 }),
      c('5', '7', 'V7', 'D', 'Diatonic dominant.'),
      c('4', '7', 'IV7', 'PD', 'Back to IV: the blues retrogression.'),
      c('1', '7', 'I7', 'T', 'Tonic.'),
      c('5', '7', 'V7', 'D', 'Turnaround back to the top.'),
    ],
  },
  {
    id: 'blues-turnaround', cat: 'blues', name: 'Blues turnaround', aka: 'V7–IV7–I7–V7', mode: 'major',
    summary: 'The last four bars of the blues, where the dominant moves backward.',
    why: 'In classical harmony V does not go to IV; this backward step, a retrogression, is the signature of the blues. V7 rises in tension, IV7 releases it partway, I7 lands, and the final V7 throws the form back to bar 1.',
    chords: [
      c('5', '7', 'V7', 'D', 'Diatonic dominant.'),
      c('4', '7', 'IV7', 'PD', 'Retrogression from V to IV.'),
      c('1', '7', 'I7', 'T', 'Tonic.'),
      c('5', '7', 'V7', 'D', 'Sends the form back to the top.'),
    ],
  },
  {
    id: 'blues-sharp-iv', cat: 'blues', name: 'Blues ♯iv°7', aka: 'IV7–♯iv°7–I7/5', mode: 'major',
    summary: 'A diminished chord carries the bass from 4̂ to 5̂ in bars 6 and 7.',
    why: 'The bass rises chromatically 4̂–♯4̂–5̂, and the return to the tonic is voiced with 5̂ in the bass. ♯iv°7 is a rootless V7♭9 of V, so it points at 5̂, and the tonic arrives over that note.',
    chords: [
      c('4', '7', 'IV7', 'PD', 'IV7 of the blues.'),
      c('#4', 'dim7', '♯iv°7', 'D', 'Built on ♯4̂: a rootless V7♭9 of V.'),
      c('1', '7', 'I7/5', 'T', 'Tonic with 5̂ in the bass.', { bass: 2 }),
    ],
  },
  {
    id: 'jazz-blues', cat: 'blues', name: 'Jazz blues', aka: 'Blues with ii–Vs', mode: 'major',
    summary: 'The 12-bar blues with secondary dominants and ii–Vs added.',
    why: 'Jazz keeps the blues form and fills in the gaps. Bar 4 gets the ii–V to IV (v7–I7), bar 6 the ♯iv°7, bar 8 the V7/ii, and the last four bars become ii–V–I and a I–VI7–ii–V turnaround in place of V–IV–I.',
    chords: [
      c('1', '7', 'I7', 'T', 'Tonic.'),
      c('4', '7', 'IV7', 'PD', 'Quick change to IV in bar 2.'),
      c('1', '7', 'I7', 'T', 'Tonic.'),
      c('5', 'm7', 'v7', 'PD', 'The ii of IV.', { bars: 0.5 }),
      c('1', '7', 'I7', 'D', 'The V of IV.', { bars: 0.5 }),
      c('4', '7', 'IV7', 'PD', 'IV.'),
      c('#4', 'dim7', '♯iv°7', 'D', 'Rootless V7♭9 of V.'),
      c('1', '7', 'I7', 'T', 'Tonic.'),
      c('6', '7', 'VI7', 'D', 'The V of ii.'),
      c('2', 'm7', 'ii7', 'PD', 'Replaces V7 of the basic blues.'),
      c('5', '7', 'V7', 'D', 'Replaces IV7 of the basic blues.'),
      c('1', '7', 'I7', 'T', 'Tonic.', { bars: 0.5 }),
      c('6', '7', 'VI7', 'D', 'Turnaround.', { bars: 0.5 }),
      c('2', 'm7', 'ii7', 'PD', 'Turnaround.', { bars: 0.5 }),
      c('5', '7', 'V7', 'D', 'Turnaround.', { bars: 0.5 }),
    ],
  },
  {
    id: 'minor-blues', cat: 'blues', name: 'Minor blues', aka: 'i–iv–♭VI7–V7–i', mode: 'minor',
    summary: 'The blues form in minor, with ♭VI7 sliding down to V7.',
    why: 'The primary chords become minor sevenths. In bar 9, ♭VI7 replaces the expected pre-dominant: it is the tritone substitute for V7/V, so its root slides down a half step to the dominant.',
    chords: [
      c('1', 'm7', 'i7', 'T', 'Minor tonic.', { bars: 4 }),
      c('4', 'm7', 'iv7', 'PD', 'Minor iv.', { bars: 2 }),
      c('1', 'm7', 'i7', 'T', 'Minor tonic.', { bars: 2 }),
      c('b6', '7', '♭VI7', 'PD', 'Built on ♭6̂: the tritone substitute for V7/V.'),
      c('5', '7', 'V7', 'D', 'From harmonic minor.'),
      c('1', 'm7', 'i7', 'T', 'Minor tonic.', { bars: 2 }),
    ],
  },

  // ───────────────────────── Modal & pop
  {
    id: 'andalusian', cat: 'modal', name: 'Andalusian cadence', aka: 'i–♭VII–♭VI–V', mode: 'minor',
    summary: 'Four chords over a bass that walks down from 1̂ to 5̂.',
    why: 'The bass descends 1̂–♭7̂–♭6̂–5̂, the lower half of the natural minor scale. The first three chords are diatonic to natural minor; only the last raises 7̂ (from harmonic minor), giving the major V the Phrygian-dominant color of flamenco. V then loops back to i.',
    chords: [
      c('1', 'm', 'i', 'T', 'Diatonic minor tonic.'),
      c('b7', '', '♭VII', 'D', 'Diatonic to natural minor: major triad on ♭7̂.'),
      c('b6', '', '♭VI', 'PD', 'Diatonic to natural minor: major triad on ♭6̂.'),
      c('5', '', 'V', 'D', 'From harmonic minor: raised 7̂.'),
    ],
    heard: '"Hit the Road Jack"; flamenco.',
  },
  {
    id: 'dorian', cat: 'modal', name: 'Dorian vamp', aka: 'i7–IV7', mode: 'minor',
    summary: 'A minor tonic paired with a major IV, built on the Dorian raised 6th.',
    why: 'In natural minor, iv is minor. Dorian raises ♭6̂ to 6̂, which becomes the 3rd of a major IV. Shuttling between i and IV highlights that raised 6th, the note that makes Dorian brighter than plain minor, and avoids any dominant pull.',
    chords: [
      c('1', 'm7', 'i7', 'T', 'Minor tonic.'),
      c('4', '7', 'IV7', 'C', 'Dorian: its 3rd is the raised 6̂.'),
    ],
    heard: '"Oye Como Va" (Tito Puente).',
  },
  {
    id: 'phrygian', cat: 'modal', name: 'Phrygian ♭II', aka: 'i–♭II–i', mode: 'minor',
    summary: 'A major chord a half step above the tonic, sliding back down.',
    why: '♭2̂ is the defining note of the Phrygian mode. As the root of a major chord a half step above i, it creates a heavy, Spanish-flavored pull back down to the tonic, used in flamenco and metal.',
    chords: [
      c('1', 'm', 'i', 'T', 'Minor tonic.'),
      c('b2', '', '♭II', 'D', 'Phrygian: major triad on ♭2̂.'),
      c('1', 'm', 'i', 'T', 'Minor tonic.'),
    ],
  },
  {
    id: 'lydian', cat: 'modal', name: 'Lydian II', aka: 'I–II', mode: 'major',
    summary: 'A major II that floats back to I instead of resolving to V.',
    why: 'II contains ♯4̂, the raised 4th of the Lydian mode. As V/V it would go to V, but here it returns to I. Without the resolution, ♯4̂ is heard as color, a bright, dreamy sound common in film music.',
    chords: [
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
      c('2', '', 'II', 'C', 'Lydian: major triad on 2̂; its 3rd is ♯4̂.'),
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
    ],
  },
  {
    id: 'aeolian-shuttle', cat: 'modal', name: 'Aeolian shuttle', aka: 'i–♭VII–♭VI–♭VII', mode: 'minor',
    summary: 'Natural-minor chords rocking without a leading tone.',
    why: 'Every chord is diatonic to natural minor and there is no raised 7̂, so nothing pulls hard to the tonic. The bass rocks 1̂–♭7̂–♭6̂–♭7̂, and the tonic returns by whole step, giving the modal, cyclical feel of rock.',
    chords: [
      c('1', 'm', 'i', 'T', 'Minor tonic.'),
      c('b7', '', '♭VII', 'D', 'Natural minor: major triad on ♭7̂.'),
      c('b6', '', '♭VI', 'PD', 'Natural minor: major triad on ♭6̂.'),
      c('b7', '', '♭VII', 'D', 'Natural minor.'),
    ],
    heard: '"All Along the Watchtower".',
  },
  {
    id: 'axis', cat: 'modal', name: 'Axis progression', aka: 'I–V–vi–IV', mode: 'major',
    summary: 'The four most common chords in pop, in a loop.',
    why: 'It contains tonic, dominant, tonic substitute and pre-dominant. V moves to vi (a deceptive motion) rather than I, and IV leads back to I (a plagal motion), so the loop never makes a full authentic cadence and can repeat indefinitely. Starting it on vi gives the minor-feeling version.',
    chords: [
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
      c('5', '', 'V', 'D', 'Diatonic dominant.'),
      c('6', 'm', 'vi', 'T', 'Diatonic tonic substitute.'),
      c('4', '', 'IV', 'PD', 'Diatonic pre-dominant.'),
    ],
    heard: '"Let It Be" (The Beatles); "Don\'t Stop Believin\'" (Journey).',
  },
  {
    id: 'doo-wop', cat: 'modal', name: 'Doo-wop progression', aka: 'I–vi–IV–V', mode: 'major',
    summary: 'The 1950s loop: tonic, its substitute, pre-dominant, dominant.',
    why: 'The order follows tonal function exactly: T (I), T substitute (vi), PD (IV), D (V), and back to T. It is the I–vi–ii–V turnaround with IV in place of ii, which is why it sounds both familiar and simple.',
    chords: [
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
      c('6', 'm', 'vi', 'T', 'Diatonic tonic substitute.'),
      c('4', '', 'IV', 'PD', 'Diatonic pre-dominant.'),
      c('5', '', 'V', 'D', 'Diatonic dominant.'),
    ],
    heard: '"Stand By Me" (Ben E. King).',
  },
  {
    id: 'pachelbel', cat: 'modal', name: 'Pachelbel progression', aka: 'I–V–vi–iii–IV–I–IV–V', mode: 'major',
    summary: 'A descending bass pattern harmonized by alternating falling fourths and rising seconds.',
    why: 'The roots alternate falling a fourth and rising a step (I–V, vi–iii, IV–I), while the melody above them walks down the scale (3̂–2̂–1̂–7̂–6̂–5̂–6̂–7̂); with V and iii in first inversion, as many pop songs play it, the bass walks down too. Every chord is diatonic; the pattern\'s regularity is what makes it endlessly repeatable as a ground bass.',
    chords: [
      c('1', '', 'I', 'T', 'Diatonic.'),
      c('5', '', 'V', 'D', 'Diatonic.'),
      c('6', 'm', 'vi', 'T', 'Diatonic.'),
      c('3', 'm', 'iii', 'T', 'Diatonic.'),
      c('4', '', 'IV', 'PD', 'Diatonic.'),
      c('1', '', 'I', 'T', 'Diatonic.'),
      c('4', '', 'IV', 'PD', 'Diatonic.'),
      c('5', '', 'V', 'D', 'Diatonic.'),
    ],
    heard: 'Pachelbel, Canon in D.',
  },
  {
    id: 'diatonic-cycle', cat: 'modal', name: 'Diatonic circle of fifths', aka: 'I–IV–vii⌀–iii–vi–ii–V–I', mode: 'major',
    summary: 'Every chord of the key, each root falling a fifth.',
    why: 'Falling by fifths through the scale visits all seven chords. To stay in the key, one fall is a diminished fifth (4̂ down to 7̂) instead of a perfect fifth; that is the only place the cycle is uneven. Each chord\'s 7th falls to the next chord\'s 3rd, so the guide-tone line descends by step the whole way.',
    chords: [
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic.'),
      c('4', 'maj7', 'IVmaj7', 'PD', 'Diatonic.'),
      c('7', 'm7b5', 'vii⌀7', 'D', 'Diatonic: the root falls a diminished fifth to reach it.'),
      c('3', 'm7', 'iii7', 'T', 'Diatonic.'),
      c('6', 'm7', 'vi7', 'T', 'Diatonic.'),
      c('2', 'm7', 'ii7', 'PD', 'Diatonic.'),
      c('5', '7', 'V7', 'D', 'Diatonic.'),
      c('1', 'maj7', 'Imaj7', 'T', 'Diatonic.'),
    ],
  },

  // ───────────────────────── Line clichés
  {
    id: 'minor-cliche', cat: 'line', name: 'Minor line cliché', aka: 'i–i(maj7)–i7–i(add6)', mode: 'minor',
    summary: 'The tonic holds while one inner voice descends chromatically.',
    why: 'Nothing changes function: every chord is the minor tonic. One voice falls 1̂–7̂–♭7̂–6̂ by half steps, creating motion and tension over a static harmony. It usually leads on to iv, where the line continues.',
    chords: [
      c('1', 'm', 'i', 'T', 'Minor tonic; the moving voice is on 1̂.'),
      c('1', 'mMaj7', 'i(maj7)', 'T', 'The voice falls to 7̂ (from harmonic minor).'),
      c('1', 'm7', 'i7', 'T', 'The voice falls to ♭7̂ (natural minor).'),
      c('1', 'm6', 'i(add6)', 'T', 'The voice falls to 6̂ (Dorian / melodic minor).'),
    ],
    heard: '"My Funny Valentine".',
  },
  {
    id: 'major-cliche-down', cat: 'line', name: 'Descending major line cliché', aka: 'I–Imaj7–I7–IV', mode: 'major',
    summary: 'A voice falls 1̂–7̂–♭7̂ and lands on 6̂ in IV.',
    why: 'The tonic holds while one voice descends by half steps. When it reaches ♭7̂ the tonic has become V7/IV, so the line naturally carries the harmony to IV, where it lands on 6̂.',
    chords: [
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
      c('1', 'maj7', 'Imaj7', 'T', 'The voice falls to 7̂.'),
      c('1', '7', 'I7', 'D', 'The voice falls to ♭7̂, making I into V7/IV.'),
      c('4', '', 'IV', 'PD', 'The voice reaches 6̂, the 3rd of IV.'),
    ],
    heard: '"Something" (The Beatles).',
  },
  {
    id: 'major-cliche-up', cat: 'line', name: 'Ascending major line cliché', aka: 'I–I+–I(add6)–I7', mode: 'major',
    summary: 'The fifth of the tonic rises chromatically.',
    why: 'One voice climbs 5̂–♯5̂–6̂–♭7̂ over a held tonic. The augmented chord in the middle is pure voice leading, and the last step again turns the tonic into V7/IV, so the line usually opens onto IV.',
    chords: [
      c('1', '', 'I', 'T', 'Diatonic tonic.'),
      c('1', 'aug', 'I+', 'T', 'The 5th is raised to ♯5̂.'),
      c('1', '6', 'I(add6)', 'T', 'The voice reaches 6̂.'),
      c('1', '7', 'I7', 'D', 'The voice reaches ♭7̂: V7/IV.'),
    ],
  },

  // ───────────────────────── Modulations
  {
    id: 'pivot', cat: 'modulation', name: 'Pivot-chord modulation', aka: 'To the dominant key', mode: 'major',
    summary: 'A chord that belongs to both keys carries the music into the new one.',
    why: 'vi in the home key is also ii in the key of V. Heard first as vi, it is reinterpreted as ii when V/V follows (♯4̂ is the leading tone of the new key). The new key is then confirmed by its own V–I. Because the pivot belongs to both keys, the move is seamless.',
    chords: [
      c('1', '', 'I', 'T', 'Home tonic.'),
      c('6', 'm', 'vi = ii', 'PD', 'The pivot: vi in the home key, ii in the key of V.'),
      c('2', '7', 'V7/V', 'D', 'The dominant of the new key; ♯4̂ is its leading tone.'),
      c('5', '', 'V = I', 'T', 'The new tonic.'),
    ],
  },
  {
    id: 'truck-driver', cat: 'modulation', name: 'Truck driver\'s modulation', aka: 'Up a whole step', mode: 'major',
    summary: 'The key jumps up a step for the final chorus.',
    why: 'The old tonic is followed by the dominant of the new key, which lies a whole step higher (VI7 is the V of II). The lift in pitch raises the energy for a last chorus. It is called a truck driver\'s modulation because it sounds like shifting up a gear.',
    chords: [
      c('1', '', 'I', 'T', 'Old tonic.'),
      c('6', '7', 'VI7 = V7', 'D', 'Built on 6̂: VI7 in the old key is V7 of the key a step up.'),
      c('2', '', 'II = I', 'T', 'The new tonic, a whole step above the old one.'),
    ],
  },
  {
    id: 'half-step-up', cat: 'modulation', name: 'Half-step modulation', aka: 'Up a half step', mode: 'major',
    summary: 'The key jumps up a half step, prepared by the new key\'s dominant.',
    why: 'The dominant of the new key is ♭VI7, whose root is a half step above 5̂ and whose 3rd is 1̂ of the old key. The old tonic note becomes the new leading tone and rises to ♭2̂, the new 1̂.',
    chords: [
      c('1', '', 'I', 'T', 'Old tonic.'),
      c('b6', '7', '♭VI7 = V7', 'D', 'Built on ♭6̂: ♭VI7 in the old key is V7 of the key a half step up.'),
      c('b2', '', '♭II = I', 'T', 'The new tonic, a half step above the old one.'),
    ],
  },
];
