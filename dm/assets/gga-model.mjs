export const fields = [
  ['companies','企业资源数量','Enterprises in portfolio',0,1000000,1],
  ['industry','八大产业客户比例 (%)','Priority-industry share (%)',0,100,.1],
  ['demand','国际化需求比例 (%)','Internationalization demand (%)',0,100,.1],
  ['conversion','付费服务转化率 (%)','Paid conversion (%)',0,100,.1],
  ['fee','月服务费 (SGD)','Monthly service fee (SGD)',0,1000000,.01],
  ['months','平均付费月数','Average paid months',0,12,1],
  ['china','企业服务方分配比例 (%)','Enterprise services operator allocation (%)',0,100,.1],
  ['global','国际运营方分配比例 (%)','Global operator allocation (%)',0,100,.1],
  ['direct','第三方直接服务成本 (SGD)','Third-party direct service costs (SGD)',0,1000000000,.01],
  ['fixed','新增固定运营成本 (SGD)','Additional fixed operating costs (SGD)',0,1000000000,.01],
  ['project','联合项目收入 (SGD)','Joint project revenue (SGD)',0,1000000000,.01],
  ['delivery','项目交付成本 (SGD)','Project delivery costs (SGD)',0,1000000000,.01],
];

export const scenarios = {
  conservative: { companies:1000, industry:30, demand:20, conversion:8, fee:1000, months:4, direct:12000, fixed:18000, project:10000, delivery:8000 },
  base: { companies:1000, industry:40, demand:35, conversion:15, fee:1500, months:6, direct:30000, fixed:42000, project:50000, delivery:32000 },
  growth: { companies:1000, industry:50, demand:50, conversion:24, fee:1800, months:8, direct:80000, fixed:90000, project:150000, delivery:90000 },
};

export function calculateGrowth(input) {
  for (const [id,,, min,max,step] of fields) {
    const value = input[id];
    if (!Number.isFinite(value) || value < min || value > max || step === 1 && !Number.isInteger(value)) {
      throw new RangeError(id);
    }
  }
  if (Math.abs(input.china + input.global - 100) > 1e-8) throw new RangeError('allocation');
  const priority = input.companies * input.industry / 100;
  const qualified = priority * input.demand / 100;
  const paid = qualified * input.conversion / 100;
  const servicePerCustomer = input.fee * input.months;
  const service = paid * servicePerCustomer;
  const revenue = service + input.project;
  const directCosts = input.direct + input.delivery;
  const gross = revenue - directCosts;
  const contribution = gross - input.fixed;
  const breakEvenGap = directCosts + input.fixed - input.project;
  const breakEven = breakEvenGap <= 0 ? 0 : servicePerCustomer ? Math.ceil(breakEvenGap / servicePerCustomer) : null;
  const allocate = ratio => ({
    service: service * ratio,
    projectGross: (input.project - input.delivery) * ratio,
    costs: directCosts * ratio,
    contribution: contribution * ratio,
  });
  const sensitivity = [-5,0,5].map(offset => {
    const conversion = Math.max(0, Math.min(100, input.conversion + offset));
    return { conversion, contribution: qualified * conversion / 100 * servicePerCustomer + input.project - directCosts - input.fixed };
  });
  return {
    priority, qualified, paid, service, revenue, directCosts, gross, contribution, breakEven,
    breakEvenConversion: breakEven === 0 ? 0 : breakEven !== null && qualified ? breakEven / qualified * 100 : null,
    servicePerCustomer, customerGross: paid > 0 ? servicePerCustomer - input.direct / paid : null,
    project: input.project, parties: [allocate(input.china / 100), allocate(input.global / 100)],
    recurring: Array.from({length:12}, (_,month) => paid * input.fee * Math.min(month + 1, input.months)),
    sensitivity,
  };
}
