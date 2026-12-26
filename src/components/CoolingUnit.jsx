// Isometrik chizma. Panjara halqalari va ventilyator parraklari SVG elementlari.
function Fan() {
  return (
    <g>
      <circle r="98" fill="#bbcdee" stroke="#f7fbff" strokeWidth="3" />
      <circle r="93" fill="#254590" stroke="#a2bde1" strokeWidth="3" />
      <circle r="88" fill="url(#inside)" />
      {Array.from({ length: 7 }, (_, i) => (
        <path
          key={i}
          d="M-6 -12Q-37 -59 3 -82Q20 -89 49 -62Q57 -47 33 -30L12 -5Z"
          fill="url(#blade)"
          transform={'rotate(' + (i * 360) / 7 + ')'}
        />
      ))}
      {Array.from({ length: 15 }, (_, i) => (
        <circle
          key={i}
          fill="none"
          r={16 + i * 5.3}
          stroke="#d9ebff"
          strokeWidth={i % 4 ? 1 : 1.9}
          opacity=".87"
        />
      ))}
      {Array.from({ length: 16 }, (_, i) => (
        <path
          key={i}
          d="M0 0V91"
          stroke="#bcd4f8"
          strokeWidth="1.7"
          transform={'rotate(' + i * 22.5 + ')'}
        />
      ))}
      <circle r="17" fill="#d3e0f7" stroke="#f5fbff" strokeWidth="2" />
      <circle r="10" fill="#fff" />
    </g>
  )
}

function Duct({ path }) {
  return (
    <g fill="none" strokeLinejoin="round">
      <path d={path} stroke="#1b43a8" strokeWidth="19" />
      <path d={path} transform="translate(0 -3)" stroke="#8bafeb" strokeWidth="15" />
      <path d={path} transform="translate(0 -6)" stroke="#e4eeff" strokeWidth="8" />
    </g>
  )
}

export default function CoolingUnit() {
  return (
    <svg className="cooler" viewBox="0 0 680 480" aria-hidden="true">
      <defs>
        <linearGradient id="front" x2="0.2" y2="1">
          <stop stopColor="white" />
          <stop offset="1" stopColor="#c5dcff" />
        </linearGradient>
        <linearGradient id="side" x2="1" y2="0.5">
          <stop stopColor="#7da0df" />
          <stop offset="1" stopColor="#4974ca" />
        </linearGradient>
        <linearGradient id="blade" x2="0" y2="1">
          <stop stopColor="#7495d5" />
          <stop offset="1" stopColor="#253f74" />
        </linearGradient>
        <radialGradient id="inside">
          <stop stopColor="#315fbd" />
          <stop offset="1" stopColor="#102964" />
        </radialGradient>
        <filter id="shadow" x="-30%" y="-40%" width="170%" height="190%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>
      <g fill="none" stroke="#bdd8ff" opacity=".18">
        {Array.from({ length: 15 }, (_, i) => (
          <g key={i}>
            <path d={'M-70 ' + (i * 35 - 70) + 'l850 370'} />
            <path d={'M750 ' + (i * 35 - 70) + 'l-850 370'} />
          </g>
        ))}
      </g>
      <g stroke="#ebf8ff" strokeWidth="2" opacity=".8">
        {[
          [72, 172],
          [275, 430],
          [524, 96],
          [593, 352],
          [128, 351],
          [387, 28],
        ].map(([x, y]) => (
          <path key={x} d="M-6 0H6M0 -6V6" transform={'translate(' + x + ' ' + y + ')'} />
        ))}
      </g>
      <path d="M111 293L420 435L606 344L284 218Z" fill="#072691" opacity=".73" filter="url(#shadow)" />
      <path d="M116 257L116 296L434 437L572 373V331" fill="#173ca7" />
      <path d="M116 257L434 396V427L116 287Z" fill="#9fc4ff" />
      <path d="M434 396L572 331V363L434 427Z" fill="#547fdb" />
      <path d="M116 257L255 196L572 331L434 396Z" fill="#e1eeff" stroke="white" strokeWidth="2" />
      <Duct path="M466 301L628 226Q644 219 644 197V147Q644 129 664 120L722 95" />
      <Duct path="M470 328L662 239Q678 232 678 209V170" />
      <Duct path="M-15 346L125 283Q141 276 141 259V201Q141 191 166 180" />
      <Duct path="M-15 380L149 306Q165 299 165 278V243Q165 218 186 209" />
      <g fill="#506eba">
        <path d="M161 251v25l43 19 20-10v-24Z" />
        <path d="M362 336v25l43 19 21-11v-22Z" />
        <path d="M489 295v43l30-15v-36Z" />
      </g>
      <g strokeLinejoin="round">
        <path d="M146 93L262 42L544 162L427 215Z" fill="#f2f8ff" stroke="white" strokeWidth="3" />
        <path d="M427 214L544 162V320L427 373Z" fill="url(#side)" stroke="#aac8ff" strokeWidth="2" />
        <path d="M146 93L427 214V373L146 252Z" fill="url(#front)" stroke="#fff" strokeWidth="2.4" />
      </g>
      <g transform="matrix(.84 .36 0 .68 243 212)">
        <Fan />
      </g>
      <g transform="matrix(1 .43 0 1 334 174)">
        <rect width="1.4" height="154" fill="#a2bce5" />
        <rect x="15" y="16" width="59" height="24" rx="3" fill="#2353d6" />
        <g stroke="white" strokeWidth="3" fill="none">
          <path d="M23 22H36M29.5 22V34M52 22H46Q42 22 42 28Q42 34 46 34H52" />
        </g>
        <circle cx="66" cy="27" r="2.6" fill="#7cf7ff" />
        {Array.from({ length: 9 }, (_, i) => (
          <rect key={i} x="17" y={80 + i * 6} width="54" height="2.3" rx="1" fill="#849dc4" />
        ))}
        <circle cx="8" cy="9" r="1.4" fill="#7e9eda" />
        <circle cx="8" cy="144" r="1.4" fill="#7e9eda" />
      </g>
      <g transform="matrix(1 -.45 0 1 440 221)">
        <rect width="90" height="131" rx="4" fill="#3257a8" stroke="#b5ccf6" strokeWidth="2" />
        {Array.from({ length: 19 }, (_, i) => (
          <path key={i} d={'M4 ' + (6 + i * 6.5) + 'h82'} stroke="#779be4" strokeWidth="3" />
        ))}
        <path stroke="#5176bf" strokeWidth="5" d="M30 0V131M60 0V131" />
      </g>
      <path d="M154 104L426 222L544 169" fill="none" stroke="#6484bb" opacity=".65" />
      <path d="M186 95L265 60L504 162L426 197Z" stroke="#cddff9" strokeWidth="2" fill="#eaf3ff" />
      <path
        d="M223 119V59L153 29H72M467 254L590 195V102H631M377 354L290 393H138"
        stroke="#d3eeff"
        opacity=".85"
        fill="none"
        strokeDasharray="4 5"
      />
      {[
        [223, 119],
        [467, 254],
        [377, 354],
      ].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="10" fill="#2c63ff" opacity=".28" />
          <circle cx={x} cy={y} r="4.5" stroke="white" strokeWidth="2" fill="#2351d1" />
        </g>
      ))}
      <g fill="#dbebff" fontSize="13" fontFamily="monospace" letterSpacing="1">
        <text x="72" y="22">
          01
        </text>
        <text x="610" y="95">
          02
        </text>
        <text x="138" y="386">
          03
        </text>
      </g>
    </svg>
  )
}
