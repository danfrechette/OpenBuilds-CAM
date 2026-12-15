const BIT_CATALOG = {
    'bit-3175-2f': {
      id: 'bit-3175-2f',
      name: '1/8" (3.175mm) 2-Flute Flat Endmill',
      type: 'Flat Endmill',
      diameter: 3.175,
      flutes: 2
    },
    'bit-635-2f': {
      id: 'bit-635-2f',
      name: '1/4" (6.35mm) 2-Flute Flat Endmill',
      type: 'Flat Endmill',
      diameter: 6.35,
      flutes: 2
    },
    'bit-v60': {
      id: 'bit-v60',
      name: '60° V-Bit (0.2mm Tip)',
      type: 'V-Bit',
      diameter: 0.2,
      flutes: 2
    },
    'bit-v30': {
      id: 'bit-v30',
      name: '30° V-Bit (0.1mm Tip)',
      type: 'V-Bit',
      diameter: 0.1,
      flutes: 1
    },
    'bit-v10': {
      id: 'bit-v10',
      name: '10° V-Bit (0.1mm Tip)',
      type: 'V-Bit',
      diameter: 0.1,
      flutes: 1
    },
    'bit-laser-01': {
      id: 'bit-laser-01',
      name: 'Diode Laser Spot (0.1mm)',
      type: 'Laser / Plasma',
      diameter: 0.1,
      flutes: 0
    }
  };

  const DEFAULT_MATERIALS = [
    {
      id: 'mat-hardwood-oak-maple',
      name: 'Hardwood (Oak/Maple)',
      bits: [
        {
          bitId: 'bit-3175-2f',
          feedrate: 1200,
          plungerate: 400,
          cutdepth: 1.5,
          rpm: 18000,
          stepover: 40
        },
        {
          bitId: 'bit-635-2f',
          feedrate: 2000,
          plungerate: 600,
          cutdepth: 3.0,
          rpm: 16000,
          stepover: 45
        }
      ]
    },
    {
      id: 'mat-softwood-mdf',
      name: 'Softwood / MDF',
      bits: [
        {
          bitId: 'bit-3175-2f',
          feedrate: 1800,
          plungerate: 600,
          cutdepth: 2.5,
          rpm: 18000,
          stepover: 45
        },
        {
          bitId: 'bit-635-2f',
          feedrate: 2800,
          plungerate: 800,
          cutdepth: 4.5,
          rpm: 16000,
          stepover: 50
        }
      ]
    },
    {
      id: 'mat-cast-acrylic',
      name: 'Cast Acrylic',
      bits: [
        {
          bitId: 'bit-3175-2f',
          feedrate: 1000,
          plungerate: 300,
          cutdepth: 1.0,
          rpm: 14000,
          stepover: 35
        }
      ]
    },
    {
      id: 'mat-aluminum-6061',
      name: 'Aluminum 6061',
      bits: [
        {
          bitId: 'bit-3175-2f',
          feedrate: 600,
          plungerate: 150,
          cutdepth: 0.4,
          rpm: 16000,
          stepover: 25
        }
      ]
    },
    {
      id: 'mat-hardwood-engraving',
      name: 'Hardwood Engraving',
      bits: [
        {
          bitId: 'bit-v60',
          feedrate: 1000,
          plungerate: 300,
          cutdepth: 1.0,
          rpm: 18000,
          stepover: 20
        }
      ]
    },
    {
      id: 'mat-fr4-pcb-isolation',
      name: 'FR4 PCB Isolation',
      bits: [
        {
          bitId: 'bit-v60',
          feedrate: 250,
          plungerate: 100,
          cutdepth: 0.08,
          rpm: 20000,
          stepover: 40
        },
        {
          bitId: 'bit-v10',
          feedrate: 250,
          plungerate: 100,
          cutdepth: 0.08,
          rpm: 20000,
          stepover: 4
        }
      ]
    },
    {
      id: 'mat-3mm-birch-plywood-cut',
      name: '3mm Birch Plywood (Cut)',
      bits: [
        {
          bitId: 'bit-laser-01',
          feedrate: 300,
          plungerate: 1000,
          cutdepth: 1.0,
          rpm: 1000,
          stepover: 100
        }
      ]
    },
    {
      id: 'mat-wood-slate-engrave',
      name: 'Wood / Slate (Engrave)',
      bits: [
        {
          bitId: 'bit-laser-01',
          feedrate: 2400,
          plungerate: 1000,
          cutdepth: 1.0,
          rpm: 650,
          stepover: 80
        }
      ]
    }
  ];