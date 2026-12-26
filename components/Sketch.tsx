// Spare line drawings keep the catalogue distinguishable until owner photos arrive.
const drawings: Record<string, string> = {
  'canoe-keychain':
    'M15 73 Q45 47 101 28 Q91 59 46 78 Q28 84 15 73Z M15 73 Q47 72 101 28 M15 73 Q17 89 48 85 Q92 67 101 28 M42 55 L52 65 M64 43 L75 49 M85 35 L91 38 M16 73 q-14 -8 -3 -13 q11 -3 6 8 M17 61 a13 13 0 1 1 4 -4 M19 60 a10 10 0 1 1 5 -5',
  'the-heartkeeper':
    'M60 94 C47 79 13 60 13 39 C13 16 43 9 60 32 C75 9 107 16 107 39 C107 60 73 79 60 94Z M60 84 C39 65 20 54 20 39 C20 24 42 15 60 42 C78 15 100 24 100 39 C100 54 81 65 60 84Z M13 39 V50 C13 71 49 91 60 102 C71 91 107 71 107 50 V39 M60 94 V102 M60 74 Q86 49 92 42',
  'charming-elephant-pair':
    'M13 83 V55 C11 32 29 24 48 30 C68 17 81 32 80 54 Q93 63 90 34 Q99 40 98 55 Q94 78 73 68 L69 84 H56 L54 65 Q44 70 33 65 L30 83Z M49 41 C30 22 39 56 55 59 Q69 43 57 33 M65 42 L67 42 M13 47 Q6 52 9 67 M59 95 V83 Q61 67 82 75 Q95 69 97 83 Q105 93 107 73 Q115 97 96 91 L95 100 H88 L87 91 L73 92 L70 100 H60Z M75 80 Q87 74 82 88 Q74 88 75 80',
  'twistgo-toothbrush-holder':
    'M40 22 C40 11 80 11 80 22 L80 94 C80 105 40 105 40 94Z M40 22 C40 32 80 32 80 22 M44 22 C44 15 76 15 76 22 C76 28 44 28 44 22 M40 48 C40 58 80 58 80 48 M40 52 C40 62 80 62 80 52 M40 90 C40 100 80 100 80 90 M46 61 V89 M51 62 V90 M57 63 V91 M63 63 V91 M69 62 V90 M74 61 V89',
  'meow-hook':
    'M29 73 Q13 55 22 34 L24 15 L45 27 Q60 23 75 27 L96 15 L98 34 Q111 66 84 79 L68 83 M55 83 Q40 82 29 73 M33 49 Q40 58 47 49 M73 49 Q80 58 87 49 M57 57 H63 L60 60Z M60 60 Q55 68 50 62 M60 60 Q65 68 70 62 M30 60 L13 56 M30 65 L15 68 M90 60 L107 56 M90 65 L105 68 M54 77 V89 Q54 108 74 104 Q88 102 86 87 Q85 81 78 84 L77 89 Q76 99 66 94 L66 77Z',
  'tripod-tray':
    'M12 48 C12 18 108 18 108 48 C108 78 12 78 12 48 Z M19 48 C19 26 101 26 101 48 C101 69 19 69 19 48 Z M12 48 L15 60 C24 81 96 81 105 60 L108 48 M26 70 L23 86 Q23 91 33 89 L39 75 M52 77 V96 Q59 102 66 96 V77 M82 74 L88 89 Q96 91 97 86 L94 70 M22 53 Q60 26 98 53',
}
export default function Sketch({ id }: { id: string }) {
  const path = drawings[id]
  return path && typeof path === 'string' ? (
    <svg
      viewBox="0 0 120 120"
      aria-hidden="true"
      className="line-drawing"
      stroke="currentColor"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  ) : (
    <img width="62" src="/mark.svg" alt="" />
  )
}
