export const industries = [
  {
    id: 'aidc', name: 'AI data centers', en: 'AIDC', diagram: 11,
    brief: 'From high-density compute to power, cooling and operations, verify system interfaces and local delivery capability at each layer.',
    chain: [
      ['Compute Layer', 'GPUs and AI servers · High-density compute · AI workloads'],
      ['Rack Layer', 'High-density racks · Open Rack · Busbars and rack hardware · Rack monitoring'],
      ['Power Layer', 'UPS · PDU · 48 V power · Solid-state transformers · Energy storage and power management'],
      ['Cooling Layer', 'Direct-to-chip liquid cooling · CDU · Cold plates · Quick disconnects · Coolant and water treatment · Monitoring · Heat exchange and rejection'],
      ['Intelligence Layer', 'DCIM · BMS · AI energy management · Predictive maintenance · Operations agents'],
    ],
    products: 'GPU servers, open racks, power equipment, liquid-cooling components and operations platforms.',
    market: 'For high-density sites in Singapore and Johor, plan sourcing, product certification, engineering validation and local delivery.',
    partners: 'Data center operators, EPC and MEP firms, design consultants, liquid-cooling and power vendors, system integrators and test or certification bodies.',
  },
  {
    id: 'pet', name: 'Pet economy', en: 'Pet Economy', diagram: 15,
    brief: 'Connect feedback from home devices with retail, services and community use cases.',
    chain: [
      ['Connected pet hardware', 'Capture feeding, drinking, activity and device operation data.'], ['IoT connectivity', 'Pair devices, sync status and configure settings remotely.'],
      ['AI behavior analysis', 'Flag changes in activity and device use for owners to review.'], ['Pet services platform', 'Connect bookings, after-sales support and supply replenishment.'],
      ['Retail and community ecosystem', 'Use trial feedback to improve displays, services and products.'],
    ],
    products: 'Smart feeders, fountains, cameras and interactive devices, litter boxes, location and activity tracking, wellness apps and shop agents. Wellness functions support everyday observation.',
    market: 'For Singapore and ASEAN retail, prioritize testing in hot and humid conditions and assess local support needs.',
    partners: 'Pet equipment manufacturers worldwide, retailers, pet services, IoT companies and community operators.',
  },
  {
    id: 'robotics', name: 'Home robotics', en: 'Home Robotics', diagram: 16,
    brief: 'Assess perception through execution against household tasks and safety boundaries.',
    chain: [
      ['Multimodal sensing', 'Combine cameras, ranging, touch and voice.'], ['Environment understanding', 'Build indoor maps and recognize obstacles and objects the robot can manipulate.'],
      ['Task planning', 'Break user requests into reviewable steps.'], ['Motion control', 'Manage navigation, actuators and stop responses.'],
      ['Safe interaction', 'Verify collision limits and use around children and pets.'], ['Home applications', 'Support cleaning, patrol, companionship or smart-home coordination.'],
    ],
    products: 'Cleaning robots are an established category. Other use cases include assistance, companionship, patrol and smart-home integration. General-purpose embodied AI and on-device AI remain areas of exploration.',
    market: 'Validate coverage, obstacle handling, safe interaction and regional repair for compact apartments.',
    partners: 'Home robot manufacturers, sensor vendors, smart-home distributors and site operators.',
  },
  {
    id: 'industrial', name: 'Industrial AI', en: 'Industrial AI', diagram: 17,
    brief: 'Optimize optics, edge inference and production feedback, and validate against engineering acceptance criteria.',
    chain: [
      ['Camera + Optics + Lighting', 'Choose imaging based on defect size, cycle time and surface material.'], ['Image Acquisition', 'Manage triggers, exposure, calibration and sample traceability.'],
      ['Edge AI', 'Set latency and throughput benchmarks.'], ['Defect Detection', 'Check missed detections, false positives, sample bias and transfer performance.'],
      ['PLC / MES Integration', 'Connect reject mechanisms, work orders and product tracking.'], ['Quality Analytics', 'Track process changes through defect distributions and schedule retests.'],
    ],
    products: '2D and 3D vision, deep-learning inspection, industrial VLMs, semiconductor and PCB inspection, robot guidance, AI quality management, predictive maintenance and edge computing.',
    market: 'For ASEAN electronics lines, plan sample-based PoCs, factory acceptance tests (FAT), site acceptance tests (SAT) and delivery.',
    partners: 'Industrial camera, optics, vision software and automation suppliers, OEMs, integrators and factories.',
  },
  {
    id: 'agents', name: 'AI agents', en: 'AI Agents', diagram: 18,
    brief: 'Make retrieval, tool calls, execution and human review traceable.',
    chain: [
      ['Enterprise data', 'Connect policies, work orders and records by role.'], ['RAG', 'Retrieve the matching version of evidence from authorized sources.'],
      ['Knowledge Graph', 'Resolve relationships between organizations, assets, people and events.'], ['Agent Orchestration', 'Break down tasks, coordinate roles and manage fallbacks.'],
      ['Business Tools', 'Query approved systems, generate drafts and prepare actions.'], ['Human Approval', 'Require the owner to confirm external messages and business changes.'],
    ],
    products: 'Enterprise RAG, agent collaboration, digital workers, specialist and multimodal agents, tool calling, decision panels and trusted digital avatars.',
    market: 'Multilingual knowledge delivery and controlled automation for cross-border teams, manufacturers and technology service firms.',
    partners: 'Enterprise software vendors, knowledge-base providers, AI teams and process owners.',
  },
  {
    id: 'silver', name: 'Silver economy', en: 'Silver Economy', diagram: 19,
    brief: 'Design age-friendly services for home safety, easy digital access and community support.',
    chain: [
      ['Age-friendly devices', 'Assess accessibility and readability.'], ['Environmental sensing', 'Collect authorized information about the environment.'],
      ['AI assistance', 'Provide schedule reminders, alerts for unusual changes and links to services.'], ['Home and community services', 'Refer to family contacts or community services.'],
      ['Professional support', 'Have qualified people review cases that need further attention.'],
    ],
    products: 'Smart homes, nonmedical companion robots, accessibility devices, home safety monitors, digital services for older adults, community services and consumer experiences.',
    market: 'Validate usability with homes and communities in Singapore and ASEAN. Qualified people support health-related use cases.',
    partners: 'Community groups, age-friendly device vendors, retailers and home service operators.',
  },
  {
    id: 'security', name: 'Intelligent security', en: 'Intelligent Security', diagram: 20,
    brief: 'Correlate events from multiple sources and retain human review and alert evaluation records.',
    chain: [
      ['Camera / Audio / IoT', 'Connect video, audio, access control and sensors within approved scopes.'], ['Edge AI', 'Extract events at the edge to minimize raw data transfers.'],
      ['VMS', 'Manage video indexes, permissions, retention periods and access records.'], ['Event Correlation', 'Deduplicate events and assess alert accuracy.'],
      ['Command Centre', 'Duty officers review incidents and supporting evidence.'], ['Response Workflow', 'Assign cases according to the response plan and record outcomes and false alerts.'],
    ],
    products: 'Video analytics, unusual sound detection, access control, sensor fusion, video VLMs, alert management, fire protection and smart infrastructure.',
    market: 'Malls, campuses and infrastructure operators need privacy, false-alert controls, integration and a clear chain of responsibility.',
    partners: 'Device and video platform vendors, integrators, property managers and privacy advisers.',
  },
  {
    id: 'heritage', name: 'Family heritage', en: 'Family Heritage', diagram: 21,
    brief: 'Connect oral histories and family archives with traceable sources, permissions and long-term preservation.',
    chain: [
      ['Historical material collection', 'Record family permissions, ownership and retention periods.'], ['OCR and speech transcription', 'Link each transcript version back to its source.'],
      ['Relationship identification', 'Ask authorized members to verify aliases and disputed relationships.'], ['Family knowledge graph', 'Record people, events, places and evidence sources.'],
      ['Private RAG', 'Retrieve and cite archives according to member permissions.'], ['Family agent', 'Answer questions in multiple languages with archival citations.'],
    ],
    products: 'Digital genealogies, family archives, historic photos and documents, oral histories, multilingual knowledge bases, cultural preservation and private family agents.',
    market: 'Digitization, data sovereignty and preservation for cross-border families and cultural archives. The demo uses synthetic data.',
    partners: 'Archive digitization providers, cultural institutions, private deployment teams and authorized family administrators.',
  }
];

export const aidcChains = [
  { id: 12, name: 'Rack supply chain', nodes: [
    ['Open Rack', 'Verify dimensions, usable rack units, load limits and equipment compatibility. Check structural drawings, grounding and installation tests with rack fabricators and MEP consultants.'],
    ['Busbars and connectors', 'Check continuous current, temperature rise, mating tolerances and insertion cycles. Busbar suppliers and testing labs review contact and overheating risks.'],
    ['Rack monitoring', 'Verify temperature, power metering, alarm mapping and DCIM interfaces with equipment suppliers and local integrators.'],
  ]},
  { id: 13, name: 'Power supply chain', nodes: [
    ['UPS', 'Check load curves, redundancy, fault capacity, efficiency and bypass maintenance. Confirm test evidence and local support.'],
    ['PDU', 'Check phase configuration, circuit ratings, protection coordination, breakers and metering accuracy. Assess fault isolation and thermal performance.'],
    ['V and solid-state transformers', 'Assess low-voltage busbars and the power topology against the system design. Solid-state transformers remain exploratory. Validate efficiency curves, grid integration and isolation.'],
    ['Energy storage and power management', 'Check backup duration, protection logic, system coordination and recovery plans with electrical consultants and independent reviewers.'],
  ]},
  { id: 14, name: 'Cooling supply chain', nodes: [
    ['CDU', 'The coolant distribution unit exchanges heat between facility and technology cooling loops. Key parameters include heat load, flow, pressure differential, supply-to-return temperature difference and pump redundancy. Verify coolant compatibility, communications and service support. Manufacturers, consultants, integrators and labs assess leakage, corrosion and loss of pressure.'],
    ['Cold plates', 'Check thermal resistance, materials, pressure-drop curves and mounting pressure. Validate corrosion, blockage and thermal cycling.'],
    ['Quick disconnects', 'Verify flow, pressure drop, seal materials, spillage and mating cycles. Check mating compatibility and service clearance.'],
    ['Coolant and water treatment', 'Verify chemical compatibility, filtration, concentration, top-up strategy and ownership of sampling and maintenance.'],
    ['Heat exchange and cooling monitoring', 'Check heat-transfer capacity margins, alarm thresholds, sensor accuracy and failure detection. Engineering partners verify system coordination.'],
  ]},
];
