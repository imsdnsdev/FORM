'use strict';
// Flat cut-outs combine a pose, a simple background shape and a few working zones.
function formaFigure(which, extra=''){
 const svg=(path,kind='ink')=>`<path class="${kind}" d="${path}"/>`;
 const pair=content=>content+'<g transform="translate(200 0) scale(-1 1)">'+content+'</g>';
 const disk=(x,y,r,ink='ink')=>`<circle class="${ink}" cx="${x}" cy="${y}" r="${r}"/>`;
 const line=(d,w,c='ink')=>`<path d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" class="line-${c}"/>`;
 const head=(dx=0,dy=0)=>`<g transform="translate(${dx} ${dy})">${svg('M82 34Q82 16 101 16Q118 16 118 34L116 45Q111 57 101 57T84 46Z')}${svg('M82 35Q78 16 99 13L123 14Q120 28 102 26Q86 24 82 35Z','shade')}</g>`;
 let pose='';
 if(which===1){
  // Pulldown, rear view.
  pose=line('M100 0V15',4)+disk(100,15,5.5)+line('M10 31L42 15H158L190 31',7)+
   pair(svg('M84 81L37 70 41 29Q43 20 37 17Q27 11 24 24L14 71Q11 85 23 90L68 120Z')+
   svg('M21 83Q24 68 45 70L69 76 63 102Z','accent')+svg('M23 77L32 44 31 66Z','shade'))+
   svg('M92 55H108L112 65 135 72Q152 75 147 99L129 139 130 170H70L71 139 53 99Q48 75 65 72L88 65Z')+
   pair(svg('M99 77L76 70Q55 70 59 87L78 132 99 148 89 116Z','accent')+svg('M61 84Q66 75 91 80L64 88Z','glint'))+
   head(0,12);
 }else if(which===0){
  // Chest / upper arms.
  pose=pair(svg('M81 73L56 81 30 82 40 54Q46 40 34 39L27 40Q21 40 18 51L8 85Q6 106 23 108L64 112Z')+
    svg('M18 94Q29 68 52 76L69 82 60 108Q30 110 18 94Z','accent')+
    svg('M24 89Q41 75 58 84L44 77Q35 76 24 89Z','glint')+
    line('M12 38L58 49',5)+line('M21 31L17 48 M52 38L48 55',8))+
   svg('M56 77Q57 69 70 67L90 63 93 47H108L110 63 132 67Q145 69 146 82L128 135 132 169H68L72 135 54 88Z')+
   pair(svg('M97 77Q86 72 76 73Q62 75 63 87L65 100Q87 108 98 99Z','accent')+
   svg('M64 87Q64 73 80 75L92 78Q70 78 64 87Z','glint'))+
   head(0,-2)+svg('M70 130L130 113 128 121 72 140Z','shade');
 }else if(which===2){
  // Wide stance squat. One continuous bar and two shoulder caps.
  pose=pair(svg('M99 92L118 93 158 111Q167 115 164 129L155 153 174 158 175 164H133L135 130 98 121Z')+
  svg('M115 96L155 113Q160 115 160 121L153 132 108 116Z','accent')+
  svg('M124 103L155 115 130 110Z','glint'))+
  svg('M93 41H107L110 51 129 55Q139 58 134 76L122 95 129 108 100 122 71 108 78 95 66 76Q61 58 71 55L90 51Z')+
  pair(svg('M125 54Q133 52 142 67L151 77 161 55Q165 48 171 51Q176 54 172 64L161 91Q156 103 144 95L121 77Z')+
  svg('M114 55Q132 49 139 66L143 72 126 78 116 69Z','accent'))+
  svg('M72 85L127 78 123 87 76 94Z','shade')+
  svg('M93 20Q78 0 66 14C55 24 59 39 40 35Q71 53 77 30Q79 19 95 27Z','shade')+
  head(0,-8)+line('M8 57H192',6)+pair(line('M21 40V74',10)+line('M12 46V68',6)+disk(33,55,8));
 }else{
  // Seated core.
  pose=svg('M97 72L80 57 89 30 76 27 59 61 85 93ZM111 77L144 84 162 48 150 43 135 63 117 54Z')+
  head(10,-5)+svg('M88 52H122Q139 61 129 78L115 109 129 127 72 136 65 113Z')+
  svg('M84 81L120 74 108 105 73 111Z','accent')+
  line('M87 128L67 97 25 139H12M105 128L138 94 174 140H191',20);
 }
 return `<svg class="figure art${which} ${extra}" aria-hidden="true" focusable="false" viewBox="0 0 200 164" fill="none">
 <g opacity=".18" class="shape">${disk(100,95,68,'accent')}</g>
 <g class="rays">${line('M5 133L40 120 M12 144L40 134 M153 26L188 11',3,'ray')}</g>
 ${pose}</svg>`
}
function motif(p){
 const groups=new Set(p.items.map(x=>catalog[x.id].group));
 if(groups.has('Ноги')||groups.has('Плечи'))return 2;
 if(groups.has('Спина')||groups.has('Трицепс'))return 1;
 if(groups.has('Грудь')||groups.has('Бицепс'))return 0;
 return 3;
}


 // Silhouette glyphs for the seven filters. Position is a second cue beside colour.
function libraryStamp(group){
 if(group==='Все')return `<svg class="stampIcon" aria-hidden="true" viewBox="0 0 52 50"><g transform="translate(2 1)"><rect x="3" y="3" width="19" height="19" rx="6"/><rect x="26" y="3" width="19" height="19" rx="6"/><rect x="3" y="26" width="19" height="19" rx="6"/><rect x="26" y="26" width="19" height="19" rx="6"/></g></svg>`;
 const zones={
 'Грудь':'M15 17Q16 15 24 16L25 24 16 24Z M37 17Q36 15 28 16L27 24 36 24Z',
 'Спина':'M14 15L26 18 38 15 33 29 26 34 19 29Z',
 'Бицепс':'M8 20L14 18 14 29 6 30Z M44 20L38 18 38 29 46 30Z',
 'Трицепс':'M6 17L13 18 12 27 3 30Z M46 17L39 18 40 27 49 30Z',
 'Пресс':'M19 26H33L32 36 26 40 20 36Z',
 'Плечи':'M5 23Q3 13 16 13L15 20Z M47 23Q49 13 36 13L37 20Z',
 'Ноги':'M11 8L24 12 21 29 10 29Z M41 8L28 12 31 29 42 29Z'};
 const back=group==='Трицепс'||group==='Спина';
 const silhouette=group==='Ноги'?
 '<path d="M12 2H40L43 25 39 48 31 48 28 26 26 15 24 26 21 48H13L9 25Z"/>':
 `<circle cx="26" cy="6.5" r="6"/><path d="M23 10H29L31 13H40Q46 13 47 21L52 39H45L37 24 35 33 37 48H15L17 33 15 24 7 39H0L5 21Q6 13 12 13H21Z"/>`;
 return `<svg class="stampIcon" viewBox="0 0 52 50" aria-hidden="true">${silhouette}<path class="spot" d="${zones[group]||''}"/>${back?'<path class="direction" d="M21 13L26 15 31 13"/>':''}</svg>`
}
