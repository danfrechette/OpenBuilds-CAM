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
    'bit-v45': {
      id: 'bit-v45',
      name: '45° V-Bit (0.2mm Tip)',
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
    },  
    'freud-20-104': {
      id: 'freud-20-104',
      name: 'Freud #20-104 1/2" 90° V-Groove (1/4" Shank)',
      type: 'V-Bit',
      diameter: 12.7,
      flutes: 2,
      procurement: {
        vendor: 'Freud',
        partNumber: '20-104',
        sku: '',
        shankMm: 6.35,
        coating: '',
        unitUrl: 'https://www.freudtools.com/products/20-104'
      }
    },
    'freud-20-152': {
      id: 'freud-20-152',
      name: 'Freud #20-152 1/2" 60° V-Groove (1/4" Shank)',
      type: 'V-Bit',
      diameter: 12.7,
      flutes: 2,
      procurement: {
        vendor: 'Freud',
        partNumber: '20-152',
        sku: '',
        shankMm: 6.35,
        coating: '',
        unitUrl: 'https://www.freudtools.com/products/20-152'
      }
    },
    'freud-70-103': {
      id: 'freud-70-103',
      name: 'Freud #70-103 3/16" 7.5° Engraving V-Groove',
      type: 'V-Bit',
      diameter: 4.7625,
      flutes: 1,
      procurement: {
        vendor: 'Freud',
        partNumber: '70-103',
        sku: '',
        shankMm: 6.35,
        coating: '',
        unitUrl: 'https://www.freudtools.com/products/70-103'
      }
    },
    'freud-71-040': {
      id: 'freud-71-040',
      name: 'Freud #71-040 1/8" O-Flute Straight',
      type: 'Flat Endmill',
      diameter: 3.175,
      flutes: 1,
      procurement: {
        vendor: 'Freud',
        partNumber: '71-040',
        sku: '',
        shankMm: 6.35,
        coating: '',
        unitUrl: 'https://www.freudtools.com/products/71-040'
      }
    },
    'freud-72-101': {
      id: 'freud-72-101',
      name: 'Freud #72-101 1/4" Up-Cut Spiral Ball Nose',
      type: 'Ball Nose',
      diameter: 6.35,
      flutes: 2,
      procurement: {
        vendor: 'Freud',
        partNumber: '72-101',
        sku: '',
        shankMm: 6.35,
        coating: '',
        unitUrl: 'https://www.freudtools.com/products/72-101'
      }
    },
    'freud-73-762': {
      id: 'freud-73-762',
      name: 'Freud #73-762 1/8" O-Flute Up-Cut Spiral',
      type: 'Flat Endmill',
      diameter: 3.175,
      flutes: 1,
      procurement: {
        vendor: 'Freud',
        partNumber: '73-762',
        sku: '',
        shankMm: 6.35,
        coating: '',
        unitUrl: 'https://www.freudtools.com/products/73-762'
      }
    },
    'freud-75-025': {
      id: 'freud-75-025',
      name: 'Freud #75-025 1/4" O-Flute Up-Cut Spiral',
      type: 'Flat Endmill',
      diameter: 6.35,
      flutes: 1,
      procurement: {
        vendor: 'Freud',
        partNumber: '75-025',
        sku: '',
        shankMm: 6.35,
        coating: '',
        unitUrl: 'https://www.freudtools.com/products/75-025'
      }
    },
    'freud-75-101': {
      id: 'freud-75-101',
      name: 'Freud #75-101 3/16" Up-Cut Spiral',
      type: 'Flat Endmill',
      diameter: 4.7625,
      flutes: 2,
      procurement: {
        vendor: 'Freud',
        partNumber: '75-101',
        sku: '',
        shankMm: 6.35,
        coating: '',
        unitUrl: 'https://www.freudtools.com/products/75-101'
      }
      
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
          bitId: 'bit-v45',
          feedrate: 250,
          plungerate: 100,
          cutdepth: 0.08,
          rpm: 20000,
          stepover: 40
        },
        {
          bitId: 'bit-v30',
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
          stepover: 40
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