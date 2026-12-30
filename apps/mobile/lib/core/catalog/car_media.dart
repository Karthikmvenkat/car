import 'package:primedrive4u/core/catalog/car.dart';

/// Photography for the sample catalog, keyed by model slug.
///
/// The URLs are the ones the configurator's photo lookup already resolves
/// for the web app (apps/api/src/modules/configurator/images), re-checked by
/// the audit in colour-image-audit.json on 2026-10-15: every entry here
/// returned HTTP 200 and decoded at 900px or wider. They are the
/// manufacturer's own colour shots, hot-linked rather than copied, exactly
/// as the web app serves them.
///
/// Doc 01 risk R2 is therefore narrowed, not closed: these are stand-ins
/// with the same clearance question as the web app's. When the catalog API
/// of doc 05 lands, ModelMedia supplies this list and this file is deleted.
///
/// The MINI Cooper Convertible has no photo in the audit and keeps the
/// painted placeholder, which is why CarPhoto still draws one.
abstract final class CarMedia {
  static const Map<String, List<CarImage>> _bySlug = {
    // Hyundai Creta
    'hyundai-creta': <CarImage>[
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Hyundai/Creta/11439/1777531540562/Robust-Emerald-Pearl_62736a.jpg',
        colour: 'Robust Emerald Pearl',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Hyundai/Creta/11439/1777531540562/Titanium-Black-Matte_31363b.jpg',
        colour: 'Titanium Black Matte',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Hyundai/Creta/11439/1777531540562/Atlas-White-with-Titanium-Black_d6dce3.jpg',
        colour: 'Atlas White With Titanium Black Roof',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Hyundai/Creta/11439/1777531540562/Titan-Grey-Matte_6a6d77.jpg',
        colour: 'Titan Grey Matte',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Hyundai/Creta/11439/1777531540562/Starry-Night_1d2e52.jpg',
        colour: 'Starry Night',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Hyundai/Creta/11439/1777531540562/Atlas-White_d8dfe5.jpg',
        colour: 'Atlas White',
      ),
    ],
    // Tata Nexon
    'tata-nexon': <CarImage>[
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Tata/Nexon/11130/1777283399308/Pure-grey-dual-tone_626262.jpg',
        colour: 'Pure Grey Black Roof',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Tata/Nexon/11130/1777283399308/Ocean-Blue-dual-ton_203b42.jpg',
        colour: 'Ocean Blue With White Roof',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Tata/Nexon/11130/1777283399308/Pristine-white-single-tone_e2e2e2.jpg',
        colour: 'Pristine White',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Tata/Nexon/11130/1778230360652/Daytona-Grey-with-Dual-Tone_494a4c.jpg',
        colour: 'Daytona Grey Dual Tone',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Tata/Nexon/11130/1777283399308/Dark-edition--Atlas-black_090909.jpg',
        colour: 'Dark-Edition Atlas-Black',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Tata/Nexon/11130/1777283399308/Grassland-Beige-Dual-Tone_8d8b74.jpg',
        colour: 'Grassland Beige With Black Roof',
      ),
    ],
    // Maruti Suzuki Grand Vitara
    'maruti-grand-vitara': <CarImage>[
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Maruti/Grand-Vitara/10508/1778742294300/Arctic-White_969593.jpg',
        colour: 'Arctic White',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Maruti/Grand-Vitara/10508/1778742294300/Opulent-Red_690008.jpg',
        colour: 'Opulent Red',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Maruti/Grand-Vitara/10508/1778742294300/Splendid-Silver+Black_1c1d1f.jpg',
        colour: 'Splendid Silver With Black Roof',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Maruti/Grand-Vitara/10508/1778742294300/Chestnut-Brown_191512.jpg',
        colour: 'Chestnut Brown',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Maruti/Grand-Vitara/10508/1778742294300/Opulent-Red+Black_662426.jpg',
        colour: 'Opulent Red With Black',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Maruti/Grand-Vitara/10508/1778742294300/Grandeur-Grey_090b0a.jpg',
        colour: 'Grandeur Grey',
      ),
    ],
    // Tata Nexon EV
    'tata-nexon-ev': <CarImage>[
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Tata/Nexon-EV/12075/1788244566256/Empowered-Oxide-Dual-tone_c5c6bc.jpg',
        colour: 'Empowered Oxide Dual Tone',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Tata/Nexon-EV/12075/1788244566256/Pristine-white-dual-tone_d4d4d4.jpg',
        colour: 'Pristine White With Black Roof',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Tata/Nexon-EV/12075/1788244566256/Dark-Edition_292929.jpg',
        colour: 'Dark Edition',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Tata/Nexon-EV/12075/1788244566256/Pure-Grey-Dual-Tone_adadad.jpg',
        colour: 'Pure Grey With Black Roof',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Tata/Nexon-EV/12075/1788244566256/Daytona-Grey-with-Black-roof_5d5d5f.jpg',
        colour: 'Daytona Grey With Black Roof',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Tata/Nexon-EV/12075/1788244566256/Ocean-Blue-Dual-tone_8bbbc5.jpg',
        colour: 'Ocean Blue With Black Roof',
      ),
    ],
    // MG Motor MG ZS EV
    'mg-zs-ev': <CarImage>[
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/MG/ZS-EV/8880/1707210786491/223_Black_1c1b20.jpg',
        colour: 'Starry Black',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/MG/ZS-EV/8880/1707210786491/222_Gray_313642.jpg',
        colour: 'Aurora Silver',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/MG/ZS-EV/8880/1707210786491/224_White_d7d7d7.jpg',
        colour: 'Candy White',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/MG/ZS-EV/8880/1707210786491/221_Red_850208.jpg',
        colour: 'Colored Glaze Red',
      ),
    ],
    // Toyota Urban Cruiser Hyryder
    'toyota-hyryder': <CarImage>[
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Toyota/Hyryder/8979/1656919177652/226_enticing-silver_696a6e.jpg',
        colour: 'Enticing Silver',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Toyota/Hyryder/8979/1656919177652/221_speedy-blue_113761.jpg',
        colour: 'Speedy Blue',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Toyota/Hyryder/10913/1718172067366/231_cafe-white-midnight-black_858481.jpg',
        colour: 'Cafe White With Midnight Black',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Toyota/Hyryder/8979/1656919177652/225_gaming-grey_471718.jpg',
        colour: 'Gaming Grey',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Toyota/Hyryder/8979/1662719431032/228_porting-red-midnight-black_4b1b1b.jpg',
        colour: 'Sportin Red With Midnight Black',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Toyota/Hyryder/10913/1718172067366/229_enticing-silver-midnight_78797e.jpg',
        colour: 'Enticing Silver With Midnight Black',
      ),
    ],
    // Maruti Suzuki Swift
    'maruti-swift': <CarImage>[
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Maruti/Swift/9226/1747045535143/230_Pearl-Arctic-White_e8e8e8.jpg',
        colour: 'Pearl Arctic White',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Maruti/Swift/9226/1747045535143/221_Sizzling-Red-with-Bluish-black-Roof_d82825_000000.jpg',
        colour: 'Sizzling-Red With Bluish Black Roof',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Maruti/Swift/9226/1747045535143/228_Magma-Grey_6a6a65.jpg',
        colour: 'Magma Grey',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Maruti/Swift/9226/1747045535143/223_Pearl-Arctic-White-with-Bluish-Black-roof_e8e8e8_000000.jpg',
        colour: 'Pearl Arctic White With Bluish Black Roof',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Maruti/Swift/9226/1747045535143/222_Luster-Blue-with-Bluish-Black-roof_1f47c2_000000.jpg',
        colour: 'Luster Blue With Bluish Black Roof',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Maruti/Swift/9226/1747045535143/225_Bluish-Black_000000.jpg',
        colour: 'Bluish Black',
      ),
    ],
    // Tata Altroz
    'tata-altroz': <CarImage>[
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Tata/Altroz/12611/1785321090964/Ember-Glow-with-Dual-Tone_b31a00.jpg',
        colour: 'Ember-Glow With Dual Tone',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Tata/Altroz/12611/1785321090964/Royal-Blue-with-Dual-Tone_000b38.jpg',
        colour: 'Royal-Blue With Dual Tone',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Tata/Altroz/12611/1785321090964/Pristine-White-with-Dual-Tone_d1d1d1.jpg',
        colour: 'Pristine White Dual Tone',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Tata/Altroz/12611/1785321090964/Pure-Grey-with-Dual-Tone_7d7d7d.jpg',
        colour: 'Pure Grey-Dual Tone',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Tata/Altroz/12611/1785321090964/Dune-Glow-with-Dual-Tone_95816d.jpg',
        colour: 'Dune GLow With Dual Tone',
      ),
    ],
    // Honda City
    'honda-city': <CarImage>[
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Honda/City/13583/1779451336817/Platinum-White-Pearl_d3d3df.jpg',
        colour: 'Platinum White Pearl',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Honda/City/13583/1779451336817/Lunar-Silver-Metallic_84848e.jpg',
        colour: 'Lunar Silver Metallic',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Honda/City/13583/1779451336817/Obsidian-Blue-Pearl_1a2556.jpg',
        colour: 'Obsidian Blue Pearl',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Honda/City/13583/1779451336817/Meteoroid-Gray-Metallic_42474b.jpg',
        colour: 'Meteoroid Grey Metallic',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Honda/City/13583/1779451336817/Crystal-Black-Pearl_17181d.jpg',
        colour: 'Crystal Black Pearl',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Honda/City/13583/1779451336817/Radiant-Red-Metallic_981628.jpg',
        colour: 'Radiant Red Metallic',
      ),
    ],
    // Hyundai Verna
    'hyundai-verna': <CarImage>[
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Hyundai/Verna/13312/1773044789369/Titan-Grey-Matte_454949.jpg',
        colour: 'Titan Grey Matte',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Hyundai/Verna/13312/1773044789369/Starry-Night_151f2c.jpg',
        colour: 'Starry Night',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Hyundai/Verna/13312/1773044789369/Atlas-White_a5abb2.jpg',
        colour: 'Atlas White',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Hyundai/Verna/13312/1773044789369/Titan-Grey_434542.jpg',
        colour: 'Titan Grey',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Hyundai/Verna/13312/1773044789369/Atlas-White-with-Black-Roof_a5abb3.jpg',
        colour: 'Atlas White With Black Roof',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Hyundai/Verna/13312/1773044789369/Classy-Blue_11192c.jpg',
        colour: 'Classy Blue',
      ),
    ],
    // Maruti Suzuki Ertiga
    'maruti-ertiga': <CarImage>[
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Maruti/Ertiga/10288/1760527558211/Arctic-White_c5c5c5.jpg',
        colour: 'Arctic White',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Maruti/Ertiga/10288/1760527558211/Pearl-Metallic-Dignity-Brown_5f1218.jpg',
        colour: 'Pearl Metallic Dignity Brown',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Maruti/Ertiga/10288/1760527558211/Prime-Oxford-Blue_11215b.jpg',
        colour: 'Prime Oxford Blue',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Maruti/Ertiga/10288/1760527558211/Magma-Grey_5b5b5b.jpg',
        colour: 'Magma Grey',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Maruti/Ertiga/10288/1760527558211/Auburn-Red_5f1218.jpg',
        colour: 'Auburn Red',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Maruti/Ertiga/10288/1760527558211/Bluish-Black_0f1013.jpg',
        colour: 'Bluish Black',
      ),
    ],
    // Kia Carens
    'kia-carens': <CarImage>[
      CarImage(
        url: 'https://www.kia.com/content/dam/kia2/in/en/images/360vr/carens/tyw7d6617dd408/exterior/mpb/09-d.png',
        colour: 'Imperial Blue',
      ),
      CarImage(
        url: 'https://www.kia.com/content/dam/kia2/in/en/images/360vr/carens/tyw7d6617dd408/exterior/abp/09-d.png',
        colour: 'Aurora Black Pearl',
      ),
      CarImage(
        url: 'https://www.kia.com/content/dam/kia2/in/en/images/360vr/carens/tyw7d6617dd408/exterior/ud/09-d.png',
        colour: 'Clear White',
      ),
    ],
    // Mahindra XUV 7XO
    'mahindra-xuv700': <CarImage>[
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Mahindra/XUV-7XO/12666/1767691684084/EVEREST-WHITE_d0d1d5.jpg',
        colour: 'Everest White',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Mahindra/XUV-7XO/12666/1767691684084/GALAXY-GREY_303134.jpg',
        colour: 'Galaxy Grey',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Mahindra/XUV-7XO/12666/1767691684084/RUBY-VELVET_180b0e.jpg',
        colour: 'Ruby Velvet',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Mahindra/XUV-7XO/12666/1767691684084/DESERT-MYST-STHBLK_736d68.jpg',
        colour: 'Desert Myst Stealth Black',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Mahindra/XUV-7XO/12666/1767691684084/EVEREST-WHITE-STHBLK_d5d6d8.jpg',
        colour: 'Everest White Plus Stealth Black',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/Mahindra/XUV-7XO/12666/1767691684084/STEALTH-BLACK_0a0909.jpg',
        colour: 'Stealth Black',
      ),
    ],
    // MG Motor MG Windsor EV
    'mg-windsor-ev': <CarImage>[
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/MG/Windsor-EV/11848/1726050610616/223_PEARL-WHITE_c0c0c0.jpg',
        colour: 'Pearl White',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/MG/Windsor-EV/11848/1747133011968/STARBURST-BLACK_000000.jpg',
        colour: 'Starry Black',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/MG/Windsor-EV/11848/1747133011968/TURQUOISE-GREEN_2d4047.jpg',
        colour: 'Turquoise Green',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/MG/Windsor-EV/11848/1747133011968/AURORA-SILVER_-b5b5b5.jpg',
        colour: 'Aurora Silver',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/MG/Windsor-EV/11848/1747133011968/GLAZE-RED_b10404.jpg',
        colour: 'Glaze Red',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/MG/Windsor-EV/11848/1747133011968/CELADON-BLUE_2e3d52.jpg',
        colour: 'Celadon Blue',
      ),
    ],
    // BMW M4 Competition
    'bmw-m4': <CarImage>[
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/BMW/M4-Competition/11702/1725007288521/225_M-Brooklyn-Grey-metallic_878c8f.jpg',
        colour: 'Brooklyn Grey Metallic',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/BMW/M4-Competition/11702/1725007288521/227_Skyscraper-Grey-metallic_383c41.jpg',
        colour: 'Skyscraper Grey Metallic',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/BMW/M4-Competition/11702/1725007288521/230_M-Sao-Paulo-Yellow-solid_c9da63.jpg',
        colour: 'Paulo Yellow Solid',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/BMW/M4-Competition/11702/1725007288521/228_BMW-Individual-Tanzanite-Blue-metallic_283a64.jpg',
        colour: 'Tanzanite Blue Metallic',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/BMW/M4-Competition/11702/1725007288521/221_M-Toronto-Red-metallic_a10d00.jpg',
        colour: 'Toronto Red Metallic',
      ),
      CarImage(
        url: 'https://stimg.cardekho.com/images/car-images/930x620/BMW/M4-Competition/11702/1725007288521/223_M-Portimao-Blue-metallic_091b59.jpg',
        colour: 'Portimao Blue Metallic',
      ),
    ],
    // Mini Cooper Convertible: the audit found no usable photo.
    'mini-cooper-convertible': <CarImage>[],
  };

  /// The photos for [slug], newest-first as the source lists them. Empty
  /// when the lookup found none; callers must handle that.
  static List<CarImage> forSlug(String slug) => _bySlug[slug] ?? const [];
}
