export const dimensions = [
  ['product','产品技术竞争力','Product competitiveness'],
  ['quality','质量及国际认证','Quality and certification'],
  ['brand','英文网站及品牌','English website and brand'],
  ['docs','产品技术资料','Technical documents'],
  ['price','海外价格竞争力','International pricing'],
  ['sales','国际销售','International sales'],
  ['delivery','本地交付','Local delivery'],
  ['support','售后服务','After-sales support'],
  ['channel','渠道合作','Channel readiness'],
];

export function exportReadiness(values) {
  const answers = dimensions.map(([id]) => ({id, value:values[id]}));
  if (answers.some(({value})=>value !== null && ![0,1,2,3].includes(value))) throw new RangeError('Invalid readiness rating');
  const known = answers.filter(({value})=>value !== null);
  return {
    score:known.length ? Math.round(known.reduce((sum,{value})=>sum+value,0)*100/(known.length*3)) : null,
    coverage:known.length,
    priorities:answers.filter(({value})=>value===null || value<2).sort((a,b)=>(a.value??-1)-(b.value??-1)),
  };
}

const patterns = [
  ['power', /(?:\b\d+(?:\.\d+)?\s*(?:kW|MW|W)\b)/iu],
  ['temperature', /(?:-?\d+(?:\.\d+)?\s*(?:°C|℃))/iu],
  ['pressure', /(?:\b\d+(?:\.\d+)?\s*(?:bar|kPa|MPa|Pa)\b)/iu],
  ['voltage', /(?:\b\d+(?:\.\d+)?\s*(?:kV|V)\b)/iu],
  ['flow', /(?:\b\d+(?:\.\d+)?\s*(?:L\/min|m³\/h))/iu],
  ['certification', /(?:\b(?:ISO|IEC|EN|UL)\s*\d{3,8}(?:[-:]\d+)*\b)/iu],
];

export function technicalProfile(text) {
  if (typeof text !== 'string' || text.trim().length < 12 || text.length > 12_000) throw new RangeError('Invalid specification text');
  const lines = text.split(/\r?\n/u);
  return patterns.map(([field,pattern])=>{
    const evidence = [];
    for (const [index,line] of lines.entries()) {
      const matched = line.match(pattern)?.[0];
      if (matched) {
        const start = Math.max(0,line.indexOf(matched)-80);
        evidence.push({value:matched,line:index+1,context:line.slice(start,start+200)});
        if (evidence.length >= 5) break;
      }
    }
    return {field,evidence,status:evidence.length?'Candidate':'Unknown'};
  });
}
