export const demoGraph = {
  demo: true,
  nodes: [
    ['customer', 'Customer', 'Sample data center customer', 'Defines cooling capacity, power interfaces and acceptance scope.', 105, 80],
    ['demand', 'Demand', 'CDU procurement demand', 'The sample RFQ requires 800 kW of cooling and interface checks.', 290, 75],
    ['opportunity', 'Opportunity', 'Liquid-cooling equipment selection', 'Converts sample requirements into procurement checks with evidence.', 480, 65],
    ['epc', 'Organization', 'Sample EPC contractor', 'Owns integration scope and MEP interfaces.', 120, 235],
    ['consultant', 'Partner', 'Sample design consultant', 'Reviews design conditions, interfaces and operating points.', 285, 210],
    ['cdu', 'Product', 'Sample CDU', 'Simulated equipment with specifications from the lab example.', 475, 200],
    ['rack', 'Product', 'Sample rack', 'Used to verify clearance and external interfaces.', 660, 95],
    ['ups', 'Product', 'Sample UPS', 'Used to verify power and acceptance interfaces.', 670, 295],
    ['maker', 'Supplier', 'Sample liquid-cooling supplier', 'A fictional liquid-cooling supplier.', 110, 380],
    ['si', 'Partner', 'Sample regional integrator', 'A simulated Singapore integration and maintenance provider.', 280, 370],
    ['standard', 'Standard', 'Sample technical standard', 'A fictional acceptance specification used to illustrate relationships.', 670, 200],
    ['poc', 'Project', 'Sample PoC', 'Simulated on-site validation for the review workflow.', 475, 390],
    ['tech', 'Technology', 'Direct cooling technology', 'A sample technology classification linking products and solutions.', 470, 300],
    ['solution', 'Solution', 'Sample liquid-cooling solution', 'Groups the rack, CDU and power distribution into one validation scope.', 280, 285],
    ['evidence', 'Evidence', 'Sample test record', 'Synthetic test data. No equipment was tested.', 660, 395],
  ],
  edges: [
    ['customer', 'demand', 'REQUIRES'], ['demand', 'opportunity', 'MATCHES'], ['demand', 'cdu', 'MATCHES'],
    ['epc', 'solution', 'DELIVERS'], ['consultant', 'solution', 'SUPPORTED_BY'], ['maker', 'cdu', 'MANUFACTURES'],
    ['maker', 'rack', 'SUPPLIES'], ['cdu', 'rack', 'INTEGRATES_WITH'], ['cdu', 'standard', 'COMPLIES_WITH'],
    ['cdu', 'tech', 'SUPPORTED_BY'], ['solution', 'cdu', 'REQUIRES'], ['solution', 'ups', 'INTEGRATES_WITH'],
    ['si', 'poc', 'DELIVERS'], ['cdu', 'poc', 'VALIDATED_BY'], ['poc', 'evidence', 'SUPPORTED_BY'],
  ],
};

export const relations = {
  MANUFACTURES: 'Manufactures a product', SUPPLIES: 'Supplies a product to the chain', REQUIRES: 'Defines a requirement or dependency',
  COMPLIES_WITH: 'Uses evidence to verify a standard', MATCHES: 'Matches a candidate or opportunity', INTEGRATES_WITH: 'Requires system interface validation',
  DELIVERS: 'Provides integration or project delivery', VALIDATED_BY: 'Validated by a project or test', SUPPORTED_BY: 'Supported by capability or evidence',
};
