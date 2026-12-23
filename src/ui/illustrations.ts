// Inline components keep the illustrations available offline at every pixel density.
const gradient=(id:string,colors:string[],radial=false)=>{
 const tag=radial?'radialGradient':'linearGradient'
 return `<${tag} id="${id}" ${radial?'cx=".32" cy=".2" r=".85"':'x1="0" y1="0" x2=".6" y2="1"'}>${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</${tag}>`
}
const shade=(id:string)=>`<filter id="${id}" x="-40%" y="-70%" width="180%" height="250%"><feGaussianBlur stdDeviation="5"/></filter>`
const shine=(x:number,y:number,k=1)=>`<path transform="translate(${x} ${y}) scale(${k})" d="M0 -10Q1 -1 9 0Q1 1 0 10Q-1 1 -9 0Q-1 -1 0 -10" fill="currentColor"/>`
export function avocado(){
 return `<svg aria-hidden="true" class="portal-art" viewBox="0 0 202 160">
 <defs>
 ${shade('blur-a')}
 ${gradient('peel',['#639e24','#1c711d','#064831','#023229'])}
 ${gradient('pulp',['#f0fc80','#b8ec4d','#75c438'],true)}
 ${gradient('meat',['#fffec7','#f7f687','#d7ec46'],true)}
 ${gradient('pit',['#ffd08a','#ce7834','#9a411b','#572217'],true)}
 ${gradient('leaf',['#c2f867','#55bb41','#137a42'])}
 ${gradient('tomato',['#ff9265','#ff542e','#c92518','#9e1d0e'],true)}
 <path id="pear" d="M0 -64C27 -64 32 -42 43 -13C57 23 46 61 3 62C-40 63 -55 32 -46 0C-35 -34 -29 -64 0 -64"/>
 </defs>
 <ellipse cx="106" cy="139" rx="72" ry="9" filter="url(#blur-a)" fill="#075236" opacity=".27"/>
 <g transform="translate(112 72) rotate(-23)">
 <path d="M0 25 Q-1 -48 82 -21 Q66 27 0 25" fill="url(#leaf)"/><path d="M4 20Q31 3 71 -16" fill="none" stroke="#286d2e" stroke-width="2"/>
 <path d="M15 29Q54 -3 87 30Q47 64 15 29" fill="url(#leaf)"/><path d="M16 29L77 30" stroke="#2b823b" fill="none"/></g>
 <g transform="translate(92 79) rotate(28)">
 <use href="#pear" fill="url(#peel)" transform="translate(7 1) scale(1.05)"/>
 <use href="#pear" fill="url(#pulp)" stroke="#4f9323" stroke-width="2"/>
 <use href="#pear" transform="translate(0 3) scale(.87 .88)" fill="url(#meat)"/>
 <path d="M-31 -28Q-18 -69 12 -57" stroke="#fcffb5" stroke-width="3" stroke-linecap="round" fill="none"/>
 <ellipse cx="3" cy="22" rx="32" ry="33" fill="#caa22d" opacity=".7"/>
 <ellipse cx="-1" cy="19" rx="29" ry="31" fill="url(#pit)"/>
 <ellipse cx="-12" cy="3" rx="10" ry="5" transform="rotate(-28 -12 3)" fill="#ffe5ae" opacity=".46"/>
 </g>
 <g transform="translate(144 115)"><circle r="26" fill="url(#tomato)"/><ellipse cx="-14" cy="-10" rx="6" ry="3" fill="#ffc899" opacity=".65" transform="rotate(-23 -14 -10)"/>
 <path d="M-2 -18l-12 -7 13 3 8 -8 -2 9 13 4 -14 1 -5 10 -2 -9 -12 2z" fill="#287939"/><path d="M1 -18Q-1 -28 6 -33" stroke="#4e9933" stroke-width="4" fill="none" stroke-linecap="round"/></g>
 <g color="white">${shine(42,36,.88)}${shine(178,90,.52)}</g></svg>`
}
export function dumbbell(training=false){
 const plate=(x:number,r:number,d:number,outer=false)=>`<g transform="translate(${x} 0)">
 <rect x="${-d}" y="${-r}" width="${d}" height="${2*r}" fill="url(#rubber)"/>
 <ellipse cx="${-d}" rx="${r*.49}" ry="${r}" fill="url(#rubber)"/>
 <ellipse rx="${r*.49}" ry="${r}" fill="url(#face)" stroke="#80858e" stroke-width="1"/>
 <ellipse rx="${r*.39}" ry="${r*.84}" fill="#15191f" stroke="${outer?'#cefa66':'#656970'}" stroke-width="${outer?2:1}"/>
 <ellipse rx="${r*.33}" ry="${r*.74}" fill="url(#face)"/></g>`
 return `<svg aria-hidden="true" class="${training?'routine-weight':'portal-art'}" viewBox="0 0 202 160">
 <defs>${shade('blur-d')}${gradient('face',['#59616d','#2b3038','#12151c'])}
 <linearGradient id="rubber" x2="0" y2="1"><stop stop-color="#b6bfca"/><stop offset=".09" stop-color="#626a73"/><stop offset=".34" stop-color="#353c45"/><stop offset=".79" stop-color="#101317"/><stop offset="1" stop-color="#30353f"/></linearGradient>
 <linearGradient id="chrome" x2="0" y2="1"><stop stop-color="#7b828e"/><stop offset=".25" stop-color="white"/><stop offset=".5" stop-color="#9dabb9"/><stop offset=".8" stop-color="#394555"/><stop offset="1" stop-color="#b3c2d3"/></linearGradient>
 </defs>
 <ellipse cx="98" cy="140" rx="71" ry="9" filter="url(#blur-d)" opacity=".55"/>
 <g transform="translate(100 80) rotate(${training?21:-31})">
 ${training?plate(-58,49,22)+plate(-48,49,8):plate(-66,31,11,true)+plate(-46,41,14)+plate(-36,38,7)}
 <path d="M-38 -10H52V10H-38Q-48 0 -38 -10" fill="url(#chrome)"/>
 ${Array.from({length:15},(_,i)=>`<path d="M${-22+i*3} -9l3 18" stroke="#2d3440" stroke-width="1.5" opacity=".45"/>`).join('')}
 ${training?plate(50,53,18)+plate(68,53,16,true):plate(47,39,13)+plate(63,42,12)+plate(76,33,10,true)}
 <g transform="translate(${training?-9:0} 0)">
 <ellipse cx="77" rx="7" ry="13" fill="url(#chrome)"/><ellipse cx="80" rx="5" ry="10" fill="#39414c" stroke="#bcc3ce"/>
 </g></g><g opacity="${training?0:1}" color="#d3fa6c">${shine(54,34,.88)}${shine(172,109,.62)}</g></svg>`
}
export function buddy(level:number){
 const stage=level>=10?4:level>=6?3:level>=3?2:1
 const trim=['','#50db9d','#4acbff','#998eff','#ffbd3c'][stage]
 const gem=stage===4?'#ffe887':stage===3?'#ddaaff':stage===2?'#a0faff':'#82ffcb'
 return `<svg class="buddy" viewBox="0 0 160 160" aria-hidden="true">
 <defs>${gradient('shell',['#fff','#f8fffe','#c0d8dd','#8da9b3'],true)}${gradient('visor',['#304d55','#13252e','#081821'])}${gradient('armor',['white',trim,'#1c5f65'])}${shade('blur-b')}</defs>
 <ellipse cx="79" cy="147" rx="45" ry="6" fill="#174440" opacity=".23" filter="url(#blur-b)"/>
 <g class="buddy-float">
 ${stage>=3?`<path fill="url(#armor)" d="M58 90L5 65Q7 102 36 105L14 103Q21 129 54 121M106 90l49-25q-2 37-30 40l21-2q-7 26-40 18"/>`:''}
 <g fill="url(#shell)" stroke="#aac4ca" stroke-width="1"><rect x="50" y="116" width="23" height="25" rx="11"/><rect x="87" y="116" width="23" height="25" rx="11"/>
 <rect transform="rotate(32 40 104)" x="30" y="87" width="20" height="36" rx="10"/>
 <rect transform="rotate(-37 122 95)" x="111" y="78" width="22" height="39" rx="11"/>
 <rect x="49" y="82" width="62" height="48" rx="22" fill="url(#${stage>=2?'armor':'shell'})"/></g>
 <path d="M70 111C60 98 77 94 80 103C85 94 100 100 90 111L80 120Z" fill="${stage>=2?'white':trim}"/>
 <path d="M80 43V23" stroke="#1b6658" stroke-width="5"/>
 <path d="M80 31Q56 32 54 12Q77 9 80 31M80 31Q79 7 110 6Q107 31 80 31" fill="url(#armor)"/>
 <rect x="19" y="53" width="122" height="29" rx="13" fill="url(#armor)"/>
 <rect x="27" y="30" width="106" height="64" rx="30" fill="url(#shell)" stroke="#e4f7f3" stroke-width="2"/>
 <rect x="36" y="39" width="88" height="46" rx="22" fill="url(#visor)"/>
 <g fill="${gem}"><rect x="55" y="54" width="10" height="17" rx="5"/><rect x="95" y="54" width="10" height="17" rx="5"/></g>
 <path d="M74 67q6 7 12 0" fill="none" stroke="${gem}" stroke-width="3" stroke-linecap="round"/>
 ${stage===4?'<path d="M54 33L46 8L67 19L80 2L94 19L114 8L106 33Z" fill="#ffc342" stroke="#ffe991" stroke-width="2"/>':''}
 </g><g color="${trim}">${shine(23,26,.76)}${shine(140,126,.66)}</g></svg>`
}
