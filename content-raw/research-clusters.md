# Research clusters

<!--
Research clusters on the Research page. "## Heading" is a cluster; "### Title" is a card in it.
  Image   file inside assets/img/research/        Alt   description of the picture
  Caption optional note under the picture (links allowed); the picture is then shown whole, not cropped
  Text    one paragraph on one line, [label](https://url) makes a link               Tags  optional, separated by ;
After editing, run: python scripts/build_all.py
-->

## Terahertz components

### Metasurfaces for full control of free-space waves
- Image: metasurfaces.webp
- Alt: Metasurface sample under test
- Text: A metasurface is a planar array of sub-wavelength metallic or dielectric resonators. Strong interaction between incident terahertz waves and these resonators gives us fine control over amplitude, phase, and polarisation, which is especially valuable where natural materials with the right properties are scarce. We apply this to beamforming, polarisation control, sensing, and dynamic wavefront manipulation. A recurring theme is mechanical reconfiguration, where sliding or rotating layers tune polarisation converters, circular polarisers, and filters without lossy electronics.
- Tags: metasurfaces; metamaterials; frequency-selective surfaces; wavefront engineering; waveplates; flat optics; transmitarrays; reflectarrays; mechanical reconfiguration

### High-efficiency broadband terahertz antennas & lenses
- Image: antennas.webp
- Alt: Broadband terahertz antenna and lens hardware
- Text: We design beamforming devices to meet demanding requirements in bandwidth, efficiency, directivity, compactness, and fabrication complexity. A key consideration is broadband operation, capitalising on the wide bandwidth available at terahertz frequencies, while mitigating the increasing ohmic losses that limit radiation efficiency. Our research focuses on unconventional antenna and lens designs that enable practical terahertz wireless and imaging applications. Recent work includes frequency-diverse antennas for direction-of-arrival estimation, and mechanical beam steering with 3D-printed lenses, Risley prisms, and quasi-optics.
- Tags: all-dielectric antennas; leaky-wave antennas; leaky-wave radar; effective medium; GRIN optics; 3D printing; mechanical beam steering; free-form optics; frequency-diverse antennas; quasi-optics

### Substrateless integrated platform for terahertz frontends
- Image: substrateless.webp
- Alt: Substrateless silicon terahertz integrated platform
- Text: Terahertz technology is shifting from free-space optics towards integration, but high losses in metallic and dielectric materials rule out a direct adoption of conventional integrated-circuit technologies. We originated a substrateless platform of high-resistivity silicon based on effective medium theory, reaching arbitrary permittivity values with structural simplicity, near-zero dissipation, and fractional bandwidth exceeding 40%. The platform now spans crossings, couplers, resonators, filters, switches, modulators, and polarisation multiplexers, with extreme skin-depth waveguides for dense circuits.
- Tags: terahertz integration; dielectric waveguides; photonic crystals; effective medium; multiplexers; filters; modulators; slot waveguides; extreme skin-depth waveguides; 3D-printed ceramics

### Detectors
- Image: detectors.webp
- Alt: Micrograph of a patch-array antenna detector on a silicon photonic chip
- Caption: Electro-optic detector, from our collaboration with the [Cristina Benea-Chelmus group](https://www.epfl.ch/labs/hylab/) at EPFL
- Text: Detectors convert terahertz radiation into measurable signals. We work across several detector types in collaboration with various institutes, as different physical mechanisms suit different needs. Electro-optic detectors exploit the Pockels effect to resolve both the amplitude and phase of the field. In bolometric detectors, absorbed power heats a material and changes its properties. TeraFETs rectify plasma waves excited in a transistor channel, while Schottky barrier diodes and resonant tunnelling diodes rectify through their nonlinear I–V characteristics, with the negative differential resistance of the latter enhancing sensitivity.
- Tags: electro-optic detectors; Pockels effect; bolometers; TeraFETs; plasma waves; Schottky barrier diodes; resonant tunnelling diodes; nonlinear rectification

## Terahertz systems

### Quadrature homodyne radar
- Image: homodyne.webp
- Alt: Quadrature homodyne radar system
- Text: Our terahertz sensing architectures provide robustness, high sensitivity, and real-time response. Quadrature homodyne detection is central to this approach, suppressing phase noise while recovering both amplitude and phase responses of the target. The same coherent radar architecture supports micro-Doppler vibrometry down to the nanometre scale, reflectometry of active semiconductor devices, and stepped-frequency ranging of layered materials and liquids inside containers.
- Tags: quadrature homodyne; micro-Doppler; vibrometry; reflectometry; SFCW; phase noise suppression; self-homodyne; acoustic sensing

## Terahertz applications

### 6G communications and beyond
- Image: 6g.webp
- Alt: 6G communications research
- Text: Terahertz spectrum eases congestion at lower microwave and millimetre-wave bands, in theory supporting Tbit/s links over several kilometres. Line-of-sight terahertz propagation aligns well with the fixed, high-capacity links needed for dense urban base stations, last-mile connections, and data centres. On the signal-processing side we develop waveforms compliant with IEEE 802.15.3d and machine-learning methods for modulation recognition, nonlinearity compensation, and direction-of-arrival estimation; on the hardware side, all-silicon filters, couplers, and resonant-tunnelling-diode transceiver modules.
- Tags: IEEE 802.15.3d; 6G; photonics-based transceivers; resonant tunnelling diode; modulation recognition; nonlinearity compensation; direction-of-arrival estimation; waveform design; machine learning; all-silicon filters

### Non-destructive evaluation
- Image: nde.webp
- Alt: Non-destructive evaluation imaging setup
- Text: Terahertz waves penetrate plastics, paper, cloth, building materials, and other dry, non-metallic media with millimetre spatial and depth resolution. We apply terahertz imaging techniques for quality control, security screening, and medical diagnosis, across sectors including agriculture, wine, healthcare, and defence. Our systems include confocal imaging with chromatic metasurfaces for 3D see-through inspection, dark-field imaging of low-contrast features, and Risley-prism beam steering that replaces raster scanning.
- Tags: terahertz imaging; dark-field imaging; confocal imaging; coherence tomography; composites; agriculture; semiconductor inspection; security screening; synthetic aperture radar

### Spectroscopy
- Image: spectroscopy.webp
- Alt: Terahertz spectroscopy setup
- Text: The terahertz band hosts rotational, vibrational, lattice, and plasma resonances distinctive of different materials. We combine terahertz time-domain spectroscopy with vector network analysis to extract permittivity, loss tangent, and refractive index from 0.1 to 3.5 THz, supplying reference data for component design. The same measurements quantify water status in plant leaves and the composition of liquids in sealed containers, for high-fidelity material characterisation, sensing, and diagnostics.
- Tags: time-domain spectroscopy; material characterisation; permittivity and loss tangent; refractive index; metrology; signal processing

### Astronomy and atmospheric sensing
- Image: astronomy.webp
- Alt: Illustrative map of the Antarctic ozone hole: low total ozone over the South Pole
- Text: Water vapour, ozone, carbon monoxide, and complex organics show their strongest rotational transitions in the terahertz band, tracing chemical abundance, temperature, and dynamics in planetary atmospheres and star-forming regions alike. We develop the low-loss beam-control structures and high-responsivity detectors that make this progress possible. This includes our role in [Tūwhiri](https://tuwhiri.ac.nz/), a New Zealand programme led by the University of Otago that is developing a compact photonic radiometer for space-based monitoring of ozone and related gases.
- Tags: atmospheric sensing; limb sounding; ozone; stratospheric water vapour; photonic radiometer; electro-optic up-conversion; whispering gallery mode resonators; CubeSat
