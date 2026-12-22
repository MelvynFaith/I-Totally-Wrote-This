import still from "./assets/DeskClown.png";
import walk from "./assets/WalkingClown.gif";
import { memo } from "react";
import { INK } from "./pixels.js";

// Keep the middle of the wall clear for the menu. All movement is decorative.
export const StudyRoom = memo(function StudyRoom() {
  return (
    <svg className="study-room" viewBox="0 0 360 210" preserveAspectRatio="none"
      shapeRendering="crispEdges" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="wall">
          <stop stopColor="#393252"/><stop offset="1" stopColor={INK.wall}/>
        </radialGradient>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#171933"/><stop offset=".7" stopColor="#515489"/><stop offset="1" stopColor="#ba7294"/>
        </linearGradient>
        <radialGradient id="lamp">
          <stop stopColor="#ffc15a" stopOpacity=".38"/><stop offset="1" stopColor="#e96d49" stopOpacity="0"/>
        </radialGradient>
        <radialGradient id="screen">
          <stop stopColor={INK.glow} stopOpacity=".28"/><stop offset="1" stopColor={INK.glow} stopOpacity="0"/>
        </radialGradient>
        <pattern id="keys" width="5" height="3" patternUnits="userSpaceOnUse">
          <path fill="#656084" d="M0 0h4v2H0z"/>
        </pattern>
        <pattern id="grain" width="4" height="4" patternUnits="userSpaceOnUse">
          <path fill="#090817" opacity=".18" d="M0 0h1v1H0zM2 2h1v1H2z"/>
        </pattern>
        <clipPath id="glass"><path d="M0 24H71V123H0z"/></clipPath>
      </defs>
      <path fill="url(#wall)" d="M0 0h360v210H0z"/>
      <path fill="url(#grain)" d="M0 0h360v210H0z"/>
      <path fill="#171629" d="M0 0h360v5H0zM0 155h360v12H0z"/>
      <path fill={INK.plum} d="M0 5h360v1H0zM0 154h360v1H0z"/>
      {/* Window, moon and skyline */}
      <path fill="#131325" d="M0 17h79v116H0z"/>
      <path fill="#514969" d="M0 18h76v110H0z"/>
      <g clipPath="url(#glass)">
        <path fill="url(#sky)" d="M0 24h71v99H0z"/>
        <circle cx="47" cy="48" r="17" fill="#9296dd" opacity=".16"/>
        <path fill={INK.cream} d="M44 39h6v2h3v2h2v3h1v5h-2v3h-3v2h-8v-2h-3v-3h-2v-6h2v-3h2v-2h2z"/>
        <path fill="#3b4069" d="M47 38h10v14h-6v-1h-3v-2h-2v-3h-1v-5h2z"/>
        <path fill="#8985b5" opacity=".45" d="M0 59h13v-2h10v2h7v2H0zM34 69h11v-2h10v-2h16v6H34z"/>
        <path fill="#353861" d="M0 80h8V69h4v-2h8v2h3v19h8V76h11v6h9V71h8v14h12v40H0z"/>
        <path fill="#1e203e" d="M0 92h9v9h7V83h4v-3h9v3h3v17h6V89h12v8h6V78h15v45H0z"/>
        {Array.from({length: 60}, (_, i) => (
          <rect key={i} x={i * 17 % 71} y={86 + i * 13 % 33} width="2" height="2"
            fill={i % 3 ? "#8881ab" : "#e4af7f"} opacity={i % 5 ? .65 : .25}/>
        ))}
        <g className="drizzle" fill="#b7c6fa" opacity=".45">
          {Array.from({length: 7}, (_, i) => (
            <path key={i} transform={`translate(0 ${i * 24})`}
              d="M6 4h1v3H6zM17 14h1v2h-1zM33 8h1v2h-1zM52 16h1v3h-1zM64 1h1v2h-1z"/>
          ))}
        </g>
      </g>
      <path fill="#15162b" d="M0 22h73v103H0v-3h70V25H0zM24 24h4v99h-4zM0 74h71v4H0z"/>
      <path fill="#69678a" d="M0 123h81v3H0zM28 25h1v49h-1z"/>
      <path fill="#35314d" d="M0 126h81v4H0z"/>
      <path fill="#484977" opacity=".24" d="M0 130h76l31 37H0z"/>
      {/* Books and trailing plant on a floating shelf */}
      <path fill="#161325" d="M279 71h81v9h-81zM288 80h5v9h-5zM348 80h5v9h-5z"/>
      <path fill="#8d5750" d="M278 70h82v3h-82z"/>
      <path fill="#5c3941" d="M278 73h82v4h-82z"/>
      {["#87506a","#536b86","#aa7359","#625987","#95596a","#557777"].map((color, i) => {
        const h = [23,26,20,24,25,21][i]!;
        return <g key={color} transform={`translate(${318 + i*6} ${70-h})`}>
          <rect width="5" height={h} fill={color}/>
          <path d="M0 2h5v1H0zM1 6h3v5H1z" fill={INK.cream} opacity=".5"/>
        </g>;
      })}
      <path fill="#bd785f" d="M288 56h19v5h-2v7h-2v2h-11v-2h-2v-7h-2z"/>
      <path fill="#734556" d="M290 61h15v2h-15zM300 63h5v5h-2v2h-3z"/>
      <path fill="#25515a" d="M297 56V40h3v16h3v-8h10v5h-7v4h-13v3h-7v13h-2V57h4v-5h-5v-7h7v4h5v7z"/>
      <path fill="#4e968a" d="M296 45v-8h4v-3h5v7h-4v4zM302 53v-6h5v-3h6v4h-4v3h-4v2zM282 44h6v2h4v5h-6v-3h-4zM281 60h5v5h-5zM284 71h5v6h-5z"/>
      {/* Pinboard */}
      <path fill="#161426" d="M283 94h62v44h-62z"/>
      <path fill="#895655" d="M282 92h62v44h-62z"/>
      <path fill="#613e47" d="M285 95h56v38h-56z"/>
      <path fill="url(#grain)" d="M285 95h56v38h-56z"/>
      <path fill="#dcb68d" d="M290 100h18v25h-18z"/>
      <path fill="#855964" d="M293 105h12v2h-12zM293 110h10v1h-10zM293 114h12v1h-12zM293 118h6v1h-6z"/>
      <path fill="#7ea6a4" d="M313 102h13v12h-13z"/>
      <path fill="#dd9566" d="M323 116h13v12h-13z"/>
      <path fill={INK.redDark} d="M298 99h3v3h-3zM318 101h3v3h-3zM328 115h3v3h-3z"/>
      {/* Wooden desk */}
      <path fill="#161321" d="M0 166h360v44H0z"/>
      <path fill="#563748" d="M0 167h360v32H0z"/>
      <path fill="#754853" d="M0 167h360v2H0zM0 198h360v2H0z"/>
      <path fill="#37283b" d="M0 181h360v1H0zM0 200h360v6H0zM3 174h22v1H3zM72 191h26v1H72zM280 187h42v1h-42zM117 171h25v1h-25z"/>
      {/* Lamp */}
      <circle className="lamp-light" fill="url(#lamp)" cx="75" cy="146" r="61"/>
      <path fill="#ffc370" opacity=".14" d="M64 133h21l25 47H42z"/>
      <path fill="#171428" d="M29 178h26v-4H44v-26l17-23h8v-5H57l-18 25v29H29z"/>
      <path fill="#a26854" d="M39 145h2v26h-2zM29 174h24v1H29z"/>
      <path fill={INK.gold} d="M62 130h25v4H77v2h-7v-2h-8z"/>
      <path fill="#bd6651" d="M71 115h7v5h4v4h3v4h3v3H61v-3h3v-4h3v-4h4z"/>
      <path fill="#f9ae67" d="M71 116h6v2h-6zM64 128h21v2H64z"/>
      <g className="lamp-dust" fill={INK.cream}>
        {[56, 63, 69, 72, 79, 85, 92].map((x, i) => (
          <rect key={x} x={x} y={173 - (i * 7) % 14} width="1" height="1"
            style={{ animationDelay: `-${i * 1.7}s` }} />
        ))}
      </g>
      {/* Stacked notebooks and pencil */}
      <path fill="#241d34" d="M51 186h52v7H51zM58 179h40v7H58z"/>
      <path fill="#c48e74" d="M53 187h47v3H53zM60 180h35v3H60z"/>
      <path fill="#4d7185" d="M58 177h40v3H58z"/>
      <path fill="#daa15c" d="M74 174h20v2H74z"/>
      {/* Laptop */}
      <ellipse fill="#281e35" cx="180" cy="192" rx="45" ry="5"/>
      <circle fill="url(#screen)" cx="180" cy="170" r="47"/>
      <path fill="#100f22" d="M147 150h66v2h2v30l6 9v3h-82v-3l6-9v-30h2z"/>
      <path fill="#676887" d="M147 151h66v1h-66zM146 182h68l5 8h-78z"/>
      <path fill="#262a47" d="M149 154h62v25h-62z"/>
      <path fill="#51547a" d="M149 154h62v3h-62z"/>
      <path fill="#f39686" d="M151 155h2v1h-2z"/>
      <path fill={INK.gold} d="M154 155h2v1h-2zM158 162h10v1h-10zM163 168h14v1h-14z"/>
      <path fill={INK.glow} d="M154 159h14v1h-14zM170 159h9v1h-9zM158 165h13v1h-13zM154 171h5v1h-5z"/>
      <path fill={INK.mist} d="M170 162h16v1h-16zM173 165h7v1h-7zM179 168h17v1h-17z"/>
      <path className="caret" fill={INK.glow} d="M154 174h2v3h-2z"/>
      <path fill="#1c1b34" d="M150 183h60v5h-60zM173 189h14v1h-14z"/>
      <path fill="url(#keys)" d="M150 183h60v5h-60z"/>
      <path fill="#9995b2" d="M141 190h78v1h-78z"/>
      {/* Coffee */}
      <ellipse fill="#302033" cx="124" cy="188" rx="14" ry="3"/>
      <path fill="#e1ad87" d="M114 170h18v16h-2v2h-14v-2h-2v-3h-6v-10h6z"/>
      <path fill="#633946" d="M116 171h14v2h-14zM110 175h4v6h-4z"/>
      <path fill="#a56660" d="M114 173h3v11h13v-11h2v13h-2v2h-14v-2h-2z"/>
      <path className="steam" fill="#efd5c3" opacity=".6" d="M119 167v-4h2v-3h-2v-4h2v3h2v5h-2v3zM126 165v-3h2v-4h1v5h-2v2z"/>
      {/* Cat tucked against the laptop */}
      <ellipse fill="#2b1e32" cx="261" cy="185" rx="37" ry="5"/>
      <path fill="#141326" d="M230 182v-12h3v-15h3l7 7h9l8-7v12h6v-4h16v2h4v4h3v12h-3v3h-53v-2z"/>
      <path fill="#37304d" d="M235 167v-8l6 6zM254 165l4-5v7zM263 170h3v-5h15v2h-12v3z"/>
      <path fill="#d79884" d="M245 177h3v2h-3z"/>
      <path fill="#cbb9a2" d="M237 174h5v1h-5zM251 174h5v1h-5z"/>
      <path className="tail" fill="#141326" d="M279 178h13v-3h5v-7h-4v-4h6v2h3v12h-4v3h-5v2h-14z"/>
      <g className="desk-walker">
        <ellipse cx="93" cy="197" rx="8" ry="1.5" fill={INK.black} opacity=".55" />
        <image className="walker-still" href={still} x="85" y="181" width="16" height="16" />
        <image className="walker-steps" href={walk} x="85" y="181" width="16" height="16" />
      </g>
    </svg>
  );
});
