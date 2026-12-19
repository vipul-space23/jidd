export interface FoodPhoto {
  source: number;
  /** Photographer and licence, shown with the large photo. */
  credit: string;
  page: string;
}

/** Real photos from Wikimedia Commons by food id. Foods without one show an emoji instead. */
export const FOOD_PHOTOS: Record<string, FoodPhoto | undefined> = {
  f001: {
    source: require('@/assets/foods/f001.jpg'),
    credit: 'KittyKaht from Hong Kong, Hong Kong, CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:2_Chapati_warm_and_ready_to_be_eaten.jpg',
  },
  f002: {
    source: require('@/assets/foods/f001.jpg'),
    credit: 'KittyKaht from Hong Kong, Hong Kong, CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:2_Chapati_warm_and_ready_to_be_eaten.jpg',
  },
  f003: {
    source: require('@/assets/foods/f003.jpg'),
    credit: 'Hemal0105, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Bhakri_1.jpg',
  },
  f004: {
    source: require('@/assets/foods/f004.jpg'),
    credit: 'అనిల్ ఉప్పలపాటి, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Uncultivated_Greens_with_Jowar_Roti_-_Zaheerabad.jpg',
  },
  f005: {
    source: require('@/assets/foods/f005.jpg'),
    credit: 'AnsLibFan, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Ragi_roti_with_matar_filling.jpg',
  },
  f006: {
    source: require('@/assets/foods/f006.jpg'),
    credit: 'Vsigamany, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Makki_Di_Roti.JPG',
  },
  f007: {
    source: require('@/assets/foods/f007.jpg'),
    credit: 'Nithyasrm, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Triangle_paratha_(cropped).JPG',
  },
  f008: {
    source: require('@/assets/foods/f008.jpg'),
    credit: 'No machine-readable author provided. Onef9day assumed (based on copyright claims, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Aloo_Paratha_North_Indian.jpg',
  },
  f009: {
    source: require('@/assets/foods/f007.jpg'),
    credit: 'Nithyasrm, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Triangle_paratha_(cropped).JPG',
  },
  f010: {
    source: require('@/assets/foods/f010.jpg'),
    credit: 'Nithyasrm, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Picture_of_tasty_Gobi_paratha.JPG',
  },
  f011: {
    source: require('@/assets/foods/f011.jpg'),
    credit: 'Rocky231293, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Thepla_main.jpg',
  },
  f012: {
    source: require('@/assets/foods/f011.jpg'),
    credit: 'Rocky231293, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Thepla_main.jpg',
  },
  f013: {
    source: require('@/assets/foods/f013.jpg'),
    credit: 'Ocdp, CC0',
    page: 'https://commons.wikimedia.org/wiki/File:Meshi_001.jpg',
  },
  f014: {
    source: require('@/assets/foods/f014.jpg'),
    credit: 'jules / stonesoup, CC BY 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Par_cooked_brown_rice_-_stonesoup_cropped.jpg',
  },
  f015: {
    source: require('@/assets/foods/f015.jpg'),
    credit: 'Sonia Goyal, CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Jeera-rice.JPG',
  },
  f016: {
    source: require('@/assets/foods/f016.jpg'),
    credit: 'Jost Wagner, CC BY-SA 1.0',
    page: 'https://commons.wikimedia.org/wiki/File:Afghan_Palo.jpg',
  },
  f017: {
    source: require('@/assets/foods/f017.jpg'),
    credit: 'Rpande, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Dall_Khichdi.jpg',
  },
  f018: {
    source: require('@/assets/foods/f018.jpg'),
    credit: 'Sudharshan Shanmugasundaram, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Curd_Rice.jpg',
  },
  f019: {
    source: require('@/assets/foods/f019.jpg'),
    credit: 'Radhikapavan, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Chitranna_and_Payasa.jpg',
  },
  f020: {
    source: require('@/assets/foods/f020.jpg'),
    credit: 'QueerEcofeminist, CC0',
    page: 'https://commons.wikimedia.org/wiki/File:Daliya_khichdi.jpg',
  },
  f021: {
    source: require('@/assets/foods/f021.jpg'),
    credit: 'Renee Comet (Photographer), Public domain',
    page: 'https://commons.wikimedia.org/wiki/File:Oatmeal_(1).jpg',
  },
  f022: {
    source: require('@/assets/foods/f021.jpg'),
    credit: 'Renee Comet (Photographer), Public domain',
    page: 'https://commons.wikimedia.org/wiki/File:Oatmeal_(1).jpg',
  },
  f023: {
    source: require('@/assets/foods/f023.jpg'),
    credit: 'blairingmedia, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Red_quinoa.png',
  },
  f024: {
    source: require('@/assets/foods/f024.jpg'),
    credit: 'Gannu03, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Poha_4.jpg',
  },
  f025: {
    source: require('@/assets/foods/f025.jpg'),
    credit: 'Thamizhpparithi Maari, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:A_photo_of_Upma.jpg',
  },
  f026: {
    source: require('@/assets/foods/f026.jpg'),
    credit: 'Soumya dey at English Wikipedia, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Idli_Sambar.JPG',
  },
  f027: {
    source: require('@/assets/foods/f027.jpg'),
    credit: 'Vee Satayamas from Bangkok, Thailand, CC BY 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Dosa_at_Sri_Ganesha_Restauran,_Bangkok_(44570742744).jpg',
  },
  f028: {
    source: require('@/assets/foods/f028.jpg'),
    credit: 'Yakshitha, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Masala_Dosa_2023.jpg',
  },
  f029: {
    source: require('@/assets/foods/f029.jpg'),
    credit: 'Contrapunctus-1, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Rava_onion_masala_dosa_at_Udupi_Upahar,_Wilson_Garden,_Bangalore_(2025-09-19).jpg',
  },
  f030: {
    source: require('@/assets/foods/f030.jpg'),
    credit: 'Ramesh NG, CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Mini_Uttappam.jpg',
  },
  f031: {
    source: require('@/assets/foods/f031.jpg'),
    credit: 'Mdsmds0, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Gram_flour_Chilla_(Besan_ka_Cheela).JPG',
  },
  f032: {
    source: require('@/assets/foods/f032.jpg'),
    credit: 'Ryallabandi at en.wikipedia, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Pesarattu.jpg',
  },
  f033: {
    source: require('@/assets/foods/f032.jpg'),
    credit: 'Ryallabandi at en.wikipedia, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Pesarattu.jpg',
  },
  f034: {
    source: require('@/assets/foods/f034.jpg'),
    credit: 'DaCentaur at en.wikipedia, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Ragi_Porridge.jpg',
  },
  f035: {
    source: require('@/assets/foods/f035.jpg'),
    credit: 'Sharvarism, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Upwas_Special_Sabudana_Khichadi.jpg',
  },
  f036: {
    source: require('@/assets/foods/f036.jpg'),
    credit: 'VinPrasad, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Appam_-_%E0%AE%85%E0%AE%AA%E0%AF%8D%E0%AE%AA%E0%AE%AE%E0%AF%8D.jpg',
  },
  f037: {
    source: require('@/assets/foods/f037.jpg'),
    credit: 'Mathew Jibin, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Puttu_(Rice_Flour_steamed_cake).jpg',
  },
  f038: {
    source: require('@/assets/foods/f038.jpg'),
    credit: 'Veganbaking.net, CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Vegan_no-knead_whole_wheat_bread_loaf,_September_2010.jpg',
  },
  f039: {
    source: require('@/assets/foods/f039.jpg'),
    credit: 'Magadhkingdom, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Sattu_Ghol.jpg',
  },
  f040: {
    source: require('@/assets/foods/f040.jpg'),
    credit: 'Samirluhar99, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Dhokla_on_Gujrart.jpg',
  },
  f041: {
    source: require('@/assets/foods/f041.jpg'),
    credit: 'Ravi Dwivedi, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Moong_Dal_for_stuffing_in_Paratha.jpg',
  },
  f042: {
    source: require('@/assets/foods/f042.jpg'),
    credit: 'AugustineKajur, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Dal_Tadka-Delhi.jpg',
  },
  f043: {
    source: require('@/assets/foods/f043.jpg'),
    credit: 'Solehachikhalkar, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Masoor_Dal_in_Dhaba_Style.jpg',
  },
  f044: {
    source: require('@/assets/foods/f044.jpg'),
    credit: 'Gaurav Dhwaj Khadka, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Roti_with_Chana_Dal.jpg',
  },
  f045: {
    source: require('@/assets/foods/f045.jpg'),
    credit: 'Charles Haynes, CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Dal_Makhani.jpg',
  },
  f046: {
    source: require('@/assets/foods/f046.jpg'),
    credit: 'Radhikamprabhu82, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Punjabi_style_Dal_Makhani.jpg',
  },
  f047: {
    source: require('@/assets/foods/f047.jpg'),
    credit: 'Gaurav Nemade, CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Rajma_Masala_(32081557778).jpg',
  },
  f048: {
    source: require('@/assets/foods/f048.jpg'),
    credit: 'Dheerajk88, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Chole_Bhature_from_Nagpur.JPG',
  },
  f049: {
    source: require('@/assets/foods/f049.jpg'),
    credit: 'Nikitamusaddi, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:DRY_KALA_CHANA_MASALA.jpg',
  },
  f050: {
    source: require('@/assets/foods/f050.jpg'),
    credit: 'AnsLibFan, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Traditionally_Sprouted_Moong.jpg',
  },
  f051: {
    source: require('@/assets/foods/f051.jpg'),
    credit: 'Jud McCranie, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Black-eyed_peas_close_up.jpg',
  },
  f052: {
    source: require('@/assets/foods/f052.jpg'),
    credit: 'Kalaiselvi Murugesan, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Pumpkin_sambar.JPG',
  },
  f053: {
    source: require('@/assets/foods/f053.jpg'),
    credit: 'Miansari66, Public domain',
    page: 'https://commons.wikimedia.org/wiki/File:Rasam.JPG',
  },
  f054: {
    source: require('@/assets/foods/f054.jpg'),
    credit: 'Ams4wiki, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Kadhi_Pakora.jpg',
  },
  f055: {
    source: require('@/assets/foods/f055.jpg'),
    credit: 'CharlesPoterai, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Soya_chunks_for_sale.jpg',
  },
  f056: {
    source: require('@/assets/foods/f056.jpg'),
    credit: 'Rashmi Biswas, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Nutrela_Soya_Chunks_Curry.jpg',
  },
  f057: {
    source: require('@/assets/foods/f057.jpg'),
    credit: 'DryPot, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Japanese_SilkyTofu_(Kinugoshi_Tofu).JPG',
  },
  f058: {
    source: require('@/assets/foods/f058.jpg'),
    credit: 'Sanjay Acharya, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Sa-horsegram.jpg',
  },
  f059: {
    source: require('@/assets/foods/f059.jpg'),
    credit: 'Lalitstar at English Wikipedia, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Matki.JPG',
  },
  f060: {
    source: require('@/assets/foods/f060.jpg'),
    credit: 'Lili Arsova, CC0',
    page: 'https://commons.wikimedia.org/wiki/File:%D0%92%D0%B5%D0%B3%D0%B0%D0%BD_%D1%81%D0%B0%D0%BB%D0%B0%D1%82%D0%B0.jpg',
  },
  f061: {
    source: require('@/assets/foods/f061.jpg'),
    credit: 'Sonja Pauen - Stanhopea, CC BY 2.0 de',
    page: 'https://commons.wikimedia.org/wiki/File:Panir_Paneer_Indian_cheese_fresh.jpg',
  },
  f062: {
    source: require('@/assets/foods/f061.jpg'),
    credit: 'Sonja Pauen - Stanhopea, CC BY 2.0 de',
    page: 'https://commons.wikimedia.org/wiki/File:Panir_Paneer_Indian_cheese_fresh.jpg',
  },
  f063: {
    source: require('@/assets/foods/f063.jpg'),
    credit: 'Maskaravivek, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Homemade_Paneer_Bhurji.jpg',
  },
  f064: {
    source: require('@/assets/foods/f064.jpg'),
    credit: 'Lopanayak, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Palakpaneer_Rayagada_Odisha_0009.jpg',
  },
  f065: {
    source: require('@/assets/foods/f065.jpg'),
    credit: 'CNEcija12345, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Matar_paneer_dish.jpg',
  },
  f066: {
    source: require('@/assets/foods/f066.jpg'),
    credit: 'NIAID, CC BY 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Glass_of_Milk_(33657535532).jpg',
  },
  f067: {
    source: require('@/assets/foods/f066.jpg'),
    credit: 'NIAID, CC BY 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Glass_of_Milk_(33657535532).jpg',
  },
  f068: {
    source: require('@/assets/foods/f066.jpg'),
    credit: 'NIAID, CC BY 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Glass_of_Milk_(33657535532).jpg',
  },
  f069: {
    source: require('@/assets/foods/f066.jpg'),
    credit: 'NIAID, CC BY 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Glass_of_Milk_(33657535532).jpg',
  },
  f070: {
    source: require('@/assets/foods/f070.jpg'),
    credit: 'Goumisao, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Curd_in_a_traditional_Manipuri_earthen_pot.JPG',
  },
  f071: {
    source: require('@/assets/foods/f070.jpg'),
    credit: 'Goumisao, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Curd_in_a_traditional_Manipuri_earthen_pot.JPG',
  },
  f072: {
    source: require('@/assets/foods/f072.jpg'),
    credit: 'No machine-readable author provided. Omernos~commonswiki assumed (based on copyr, Public domain',
    page: 'https://commons.wikimedia.org/wiki/File:Labneh01.jpg',
  },
  f073: {
    source: require('@/assets/foods/f072.jpg'),
    credit: 'No machine-readable author provided. Omernos~commonswiki assumed (based on copyr, Public domain',
    page: 'https://commons.wikimedia.org/wiki/File:Labneh01.jpg',
  },
  f074: {
    source: require('@/assets/foods/f074.jpg'),
    credit: 'Nitin, CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Mint_lassi.jpg',
  },
  f075: {
    source: require('@/assets/foods/f075.jpg'),
    credit: 'Raksanand, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Salt_lassi.jpg',
  },
  f076: {
    source: require('@/assets/foods/f076.jpg'),
    credit: 'Gpkp, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Food_Fair_(2025)_11.jpg',
  },
  f077: {
    source: require('@/assets/foods/f077.jpg'),
    credit: 'Matěj Baťha, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:%C5%A0v%C3%A9dsk%C3%BD_kol%C3%A1%C4%8D_naruby_904_(cropped).JPG',
  },
  f078: {
    source: require('@/assets/foods/f078.jpg'),
    credit: 'Takeaway, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Eru_goudkuipje_sambal.jpg',
  },
  f079: {
    source: require('@/assets/foods/f079.jpg'),
    credit: 'Biswarup Ganguly, CC BY 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Chhena_Ball_-_Rasgulla_Preparation_-_Digha_-_East_Midnapore_-_2015-05-02_9555.JPG',
  },
  f080: {
    source: require('@/assets/foods/f080.jpg'),
    credit: 'Miansari66, Public domain',
    page: 'https://commons.wikimedia.org/wiki/File:Khoya.JPG',
  },
  f081: {
    source: require('@/assets/foods/f081.jpg'),
    credit: 'Amin, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Soft-boiled-egg.jpg',
  },
  f082: {
    source: require('@/assets/foods/f082.jpg'),
    credit: '3steph14, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Hard_boiled_egg_2.jpg',
  },
  f083: {
    source: require('@/assets/foods/f083.jpg'),
    credit: 'Renee Comet (photographer), Public domain',
    page: 'https://commons.wikimedia.org/wiki/File:FoodOmelete.jpg',
  },
  f084: {
    source: require('@/assets/foods/f084.jpg'),
    credit: 'Praveen from Bangalore, India, CC BY 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Spicy_egg_bhurji_@_the_eggfactory.jpg',
  },
  f085: {
    source: require('@/assets/foods/f085.jpg'),
    credit: 'https://onlybestrecipes.com/egg-curry-recipeegg-curry-recipe/, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Spicy_Anda_Curry.jpg',
  },
  f086: {
    source: require('@/assets/foods/f086.jpg'),
    credit: 'The Bushranger, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Butterflied_chicken_breast.jpg',
  },
  f087: {
    source: require('@/assets/foods/f087.jpg'),
    credit: 'Willis Lam, CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Roast_Chicken_Legs_and_Thighs_(31196736704).jpg',
  },
  f088: {
    source: require('@/assets/foods/f088.jpg'),
    credit: 'Gaurav Dhwaj Khadka, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Chicken_Curry_4.jpg',
  },
  f089: {
    source: require('@/assets/foods/f089.jpg'),
    credit: 'kspoddar, CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Tandoorimumbai.jpg',
  },
  f090: {
    source: require('@/assets/foods/f090.jpg'),
    credit: 'kspoddar, CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Chickentandoori.jpg',
  },
  f091: {
    source: require('@/assets/foods/f091.jpg'),
    credit: 'Cyapoj, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Keema_and_Pita.jpg',
  },
  f092: {
    source: require('@/assets/foods/f092.jpg'),
    credit: 'Dolon Prova, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Rohu_fish_curry.jpg',
  },
  f093: {
    source: require('@/assets/foods/f093.jpg'),
    credit: 'Hermann Kaser from London, United Kingdom, CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Cooked_salmon_steak.jpeg',
  },
  f094: {
    source: require('@/assets/foods/f094.jpg'),
    credit: 'Rajeeb Dutta, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Pomfret_fry_MA01.jpg',
  },
  f095: {
    source: require('@/assets/foods/f095.jpg'),
    credit: 'Jastrow, Public domain',
    page: 'https://commons.wikimedia.org/wiki/File:Maquereaux_etal.jpg',
  },
  f096: {
    source: require('@/assets/foods/f096.jpg'),
    credit: 'PRASADES, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:SURMAI_FRY.jpg',
  },
  f097: {
    source: require('@/assets/foods/f097.jpg'),
    credit: 'see below., Public domain',
    page: 'https://commons.wikimedia.org/wiki/File:Cocktail_1_bg_060702.jpg',
  },
  f098: {
    source: require('@/assets/foods/f098.jpg'),
    credit: 'Kajori.p, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Bengali_Mutton_Curry.JPG',
  },
  f099: {
    source: require('@/assets/foods/f099.jpg'),
    credit: 'Ferdous, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Ilish_fish_curry_in_Bangladesh_.jpg',
  },
  f100: {
    source: require('@/assets/foods/f100.jpg'),
    credit: 'Tamorlan, CC BY 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Lata_de_at%C3%BAn-Albo.jpg',
  },
  f101: {
    source: require('@/assets/foods/f101.jpg'),
    credit: 'Monali.mishra, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Bhindi_Masala.jpg',
  },
  f102: {
    source: require('@/assets/foods/f102.jpg'),
    credit: 'Sapanabehl, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Aloo_Ghobi.jpg',
  },
  f103: {
    source: require('@/assets/foods/f103.jpg'),
    credit: 'Dheerajk88, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Baigan_Bharta_from_Nagpur.JPG',
  },
  f104: {
    source: require('@/assets/foods/f104.jpg'),
    credit: 'Neha Sonal, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Lauki_ki_Sabzi.jpg',
  },
  f105: {
    source: require('@/assets/foods/f105.jpg'),
    credit: 'Mdsmds0, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Turai_ki_Sabzi_(Ridge_Gourd_Curry).JPG',
  },
  f106: {
    source: require('@/assets/foods/f106.jpg'),
    credit: 'Miansari66, CC0',
    page: 'https://commons.wikimedia.org/wiki/File:South_Indian_Mixed_Vegetable_Curry.JPG',
  },
  f107: {
    source: require('@/assets/foods/f107.jpg'),
    credit: 'Pradeepraajkumar1981, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Coimbatore_Spinach_Stir_Fry.jpg',
  },
  f108: {
    source: require('@/assets/foods/f108.jpg'),
    credit: 'w:en:User:Lokantha, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Saagroti.jpg',
  },
  f109: {
    source: require('@/assets/foods/f109.jpg'),
    credit: 'Biswarup Ganguly, CC BY 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Cabbage_with_Potatoes_Curry_-_Kolkata_2011-03-05_1911.JPG',
  },
  f110: {
    source: require('@/assets/foods/f110.jpg'),
    credit: 'Coyau, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Chou-fleur_02.jpg',
  },
  f111: {
    source: require('@/assets/foods/f111.jpg'),
    credit: 'Fir0002, GFDL 1.2',
    page: 'https://commons.wikimedia.org/wiki/File:Broccoli_and_cross_section_edit.jpg',
  },
  f112: {
    source: require('@/assets/foods/f112.jpg'),
    credit: 'J Doll, CC BY 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Green_Bean_Stir_Fry_(140491597).jpeg',
  },
  f113: {
    source: require('@/assets/foods/f113.jpg'),
    credit: 'Rajendra prabhune, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Fried_Bitter_Gourd_in_Mango_Sauce.jpg',
  },
  f114: {
    source: require('@/assets/foods/f114.jpg'),
    credit: 'Kham Tran - www.khamtran.com, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Green-Yellow-Red-Pepper-2009.jpg',
  },
  f115: {
    source: require('@/assets/foods/f115.jpg'),
    credit: 'Llez, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Ipomoea_batatas_006.JPG',
  },
  f116: {
    source: require('@/assets/foods/f116.jpg'),
    credit: 'benjgibbs, CC BY 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Boiled,_floury_potatoes_(5299865427).jpg',
  },
  f117: {
    source: require('@/assets/foods/f117.jpg'),
    credit: 'BriannaWalther, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Detroitdarkredbeets.png',
  },
  f118: {
    source: require('@/assets/foods/f118.jpg'),
    credit: 'domdomegg, CC BY 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Carrots_at_Ljubljana_Central_Market.JPG',
  },
  f119: {
    source: require('@/assets/foods/f119.jpg'),
    credit: 'Pranavathiyani G, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Cucumber_Slices.JPG',
  },
  f120: {
    source: require('@/assets/foods/f120.jpg'),
    credit: 'Softeis, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Tomato_je.jpg',
  },
  f121: {
    source: require('@/assets/foods/f121.jpg'),
    credit: 'Colin, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Mixed_onions.jpg',
  },
  f122: {
    source: require('@/assets/foods/f122.jpg'),
    credit: 'Preeti Tamilarasan, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Mushroom_Tikka_Masala_by_Preeti_Tamilarasan.jpg',
  },
  f123: {
    source: require('@/assets/foods/f123.jpg'),
    credit: 'Daderot, CC0',
    page: 'https://commons.wikimedia.org/wiki/File:Peas_(cooked_okay)_-_Massachusetts.jpg',
  },
  f124: {
    source: require('@/assets/foods/f124.jpg'),
    credit: 'TudorTulok, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Boiled_corn_on_a_white_plate.jpg',
  },
  f125: {
    source: require('@/assets/foods/f125.jpg'),
    credit: 'Tomaszrp, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Tinda.jpg',
  },
  f126: {
    source: require('@/assets/foods/f126.jpg'),
    credit: 'Krzysztof Golik, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Bananas_on_black_background_02.jpg',
  },
  f127: {
    source: require('@/assets/foods/f127.jpg'),
    credit: 'fir0002 flagstaffotos [at] gmail.com Canon 20D + Sigma 150mm f/2.8, GFDL 1.2',
    page: 'https://commons.wikimedia.org/wiki/File:Pink_lady_and_cross_section.jpg',
  },
  f128: {
    source: require('@/assets/foods/f128.jpg'),
    credit: 'Ivar Leidus, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Mangos_-_single_and_halved.jpg',
  },
  f129: {
    source: require('@/assets/foods/f129.jpg'),
    credit: 'Maksym Kozlenko, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Papaya_cut_half.jpg',
  },
  f130: {
    source: require('@/assets/foods/f130.jpg'),
    credit: 'Ralff Nestor Nacor, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Watermelon_slice,_May_2024.jpg',
  },
  f131: {
    source: require('@/assets/foods/f131.jpg'),
    credit: 'Ivar Leidus, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Guava_pink_fruit.jpg',
  },
  f132: {
    source: require('@/assets/foods/f132.jpg'),
    credit: 'Ivar Leidus, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Oranges_-_whole-halved-segment.jpg',
  },
  f133: {
    source: require('@/assets/foods/f133.jpg'),
    credit: 'Augustus Binu : flickr, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Pomegranate_Juice_(2019).jpg',
  },
  f134: {
    source: require('@/assets/foods/f134.jpg'),
    credit: 'Vyacheslav Argenberg, CC BY 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Grapes,_Rostov-on-Don,_Russia.jpg',
  },
  f135: {
    source: require('@/assets/foods/f135.jpg'),
    credit: 'Keith Weller, Public domain',
    page: 'https://commons.wikimedia.org/wiki/File:Pears.jpg',
  },
  f136: {
    source: require('@/assets/foods/f136.jpg'),
    credit: 'Thamizhpparithi Maari, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:A_basket_of_pineapple_cut_fruit.JPG',
  },
  f137: {
    source: require('@/assets/foods/f137.jpg'),
    credit: 'Lakshmipriya Pugal, CC0',
    page: 'https://commons.wikimedia.org/wiki/File:Sapodilla_fruit*.jpg',
  },
  f138: {
    source: require('@/assets/foods/f138.jpg'),
    credit: 'Faisal Photography, CC BY 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Muskmelon_Bangladeshi.jpg',
  },
  f139: {
    source: require('@/assets/foods/f139.jpg'),
    credit: 'stu_spivack, CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Dried_dates.jpg',
  },
  f140: {
    source: require('@/assets/foods/f140.jpg'),
    credit: 'Paweł Kuźniar (Jojo_1, Jojo), CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Raisins_01.jpg',
  },
  f141: {
    source: require('@/assets/foods/f141.jpg'),
    credit: 'Ivar Leidus, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Almonds_-_in_shell,_shell_cracked_open,_shelled,_blanched.jpg',
  },
  f142: {
    source: require('@/assets/foods/f142.jpg'),
    credit: 'Ivar Leidus, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Walnuts_-_whole_and_open_with_halved_kernel.jpg',
  },
  f143: {
    source: require('@/assets/foods/f143.jpg'),
    credit: 'Gogerr, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Dry_Roasted_Virginia_Peanuts.jpg',
  },
  f144: {
    source: require('@/assets/foods/f144.jpg'),
    credit: 'Famartin, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:2020-03-24_20_57_22_An_open_jar_of_Skippy_Creamy_Peanut_Butter_in_the_Dulles_section_of_Sterling,_Loudoun_County,_Virginia.jpg',
  },
  f145: {
    source: require('@/assets/foods/f145.jpg'),
    credit: 'Billjones94, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Cashew_nuts_in_West_Bengal_of_India.jpg',
  },
  f146: {
    source: require('@/assets/foods/f146.jpg'),
    credit: 'THOR, CC BY 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Pistachio_vera.jpg',
  },
  f147: {
    source: require('@/assets/foods/f147.jpg'),
    credit: 'Sanjay Acharya, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Brown_Flax_Seeds.jpg',
  },
  f148: {
    source: require('@/assets/foods/f148.jpg'),
    credit: 'Keegan Fields, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Seed_of_chia_(Salvia_hispanica)Salvia_hispanica_group.jpg',
  },
  f149: {
    source: require('@/assets/foods/f149.jpg'),
    credit: 'Dmitry Makeev, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Pepita_de_calabaza.jpg',
  },
  f150: {
    source: require('@/assets/foods/f150.jpg'),
    credit: 'Kaldari, Public domain',
    page: 'https://commons.wikimedia.org/wiki/File:Sunflower_Seeds_Kaldari.jpg',
  },
  f151: {
    source: require('@/assets/foods/f151.jpg'),
    credit: 'Sannidhishetty, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Phool_Makhana_(Roasted_Fox_Nuts).jpg',
  },
  f152: {
    source: require('@/assets/foods/f152.jpg'),
    credit: 'Physicistjedi, Public domain',
    page: 'https://commons.wikimedia.org/wiki/File:Leblebi.jpg',
  },
  f153: {
    source: require('@/assets/foods/f153.jpg'),
    credit: 'Shameelnurani313, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Young_Coconut_Drink.jpg',
  },
  f154: {
    source: require('@/assets/foods/f154.jpg'),
    credit: 'Biswarup Ganguly, CC BY 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Grated_Coconut_-_Howrah_2013-10-18_3541.JPG',
  },
  f155: {
    source: require('@/assets/foods/f155.jpg'),
    credit: 'Sanjay ach, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Sa-indian-gud.jpg',
  },
  f156: {
    source: require('@/assets/foods/f156.jpg'),
    credit: 'Scott Bauer, USDA ARS, Public domain',
    page: 'https://commons.wikimedia.org/wiki/File:Runny_hunny.jpg',
  },
  f157: {
    source: require('@/assets/foods/f157.jpg'),
    credit: 'Dunesaura, CC BY 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Dune_Aura_Mustard_oil_bottle_picture.jpg',
  },
  f158: {
    source: require('@/assets/foods/f158.jpg'),
    credit: 'Phu Thinh Co, CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Coconut_and_oil.jpg',
  },
  f159: {
    source: require('@/assets/foods/f159.jpg'),
    credit: 'Poyraz 72, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Oliven_V1.jpg',
  },
  f160: {
    source: require('@/assets/foods/f160.jpg'),
    credit: '＋－ at Japanese Wikipedia, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:PuffedRice.jpg',
  },
  f161: {
    source: require('@/assets/foods/f161.jpg'),
    credit: 'Kalaiselvi Murugesan, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Ragi_idli.JPG',
  },
  f162: {
    source: require('@/assets/foods/f026.jpg'),
    credit: 'Soumya dey at English Wikipedia, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Idli_Sambar.JPG',
  },
  f163: {
    source: require('@/assets/foods/f163.jpg'),
    credit: 'Nithyasrm, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Ragi_dosa.JPG',
  },
  f164: {
    source: require('@/assets/foods/f025.jpg'),
    credit: 'Thamizhpparithi Maari, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:A_photo_of_Upma.jpg',
  },
  f165: {
    source: require('@/assets/foods/f165.jpg'),
    credit: 'Salil Kumar Mukherjee, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Foxtail_millet_(Setaria_italica).jpg',
  },
  f167: {
    source: require('@/assets/foods/f167.jpg'),
    credit: 'Pankaj Oudhia, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Kodo_Millet_in_Chhattisgarh.jpg',
  },
  f168: {
    source: require('@/assets/foods/f168.jpg'),
    credit: 'Thamizhpparithi Maari, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:A_closeup_fo_Samai_millet_with_husk.JPG',
  },
  f169: {
    source: require('@/assets/foods/f169.jpg'),
    credit: 'Unknown, CC BY-SA 2.0 de',
    page: 'https://commons.wikimedia.org/wiki/File:Amaranth_und_WW.jpg',
  },
  f170: {
    source: require('@/assets/foods/f170.jpg'),
    credit: 'Shisma, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Stack_of_buckwheat_pancakes.jpg',
  },
  f171: {
    source: require('@/assets/foods/f171.jpg'),
    credit: 'Samar Fatma, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Sattu_Paratha.jpg',
  },
  f172: {
    source: require('@/assets/foods/f172.jpg'),
    credit: 'Soniya Goyal from Jaipur, India, CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Ready_missi_roti_(27427168930).jpg',
  },
  f173: {
    source: require('@/assets/foods/f173.jpg'),
    credit: 'Famartin, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:2020-05-08_19_34_28_Chapati_being_made_in_a_pan_in_the_Franklin_Farm_section_of_Oak_Hill,_Fairfax_County,_Virginia.jpg',
  },
  f174: {
    source: require('@/assets/foods/f174.jpg'),
    credit: 'Nidhi Siddharth Nigam, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Himachali_chilla.jpg',
  },
  f175: {
    source: require('@/assets/foods/f028.jpg'),
    credit: 'Yakshitha, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Masala_Dosa_2023.jpg',
  },
  f176: {
    source: require('@/assets/foods/f176.jpg'),
    credit: 'Sri2161k, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Egg_dosa.jpg',
  },
  f177: {
    source: require('@/assets/foods/f017.jpg'),
    credit: 'Rpande, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Dall_Khichdi.jpg',
  },
  f178: {
    source: require('@/assets/foods/f178.jpg'),
    credit: 'Sengai Podhuvan, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Rice,_red-rice,_AIVANAM-like.JPG',
  },
  f179: {
    source: require('@/assets/foods/f179.jpg'),
    credit: 'Sanjay Acharya, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Black_Rice.jpg',
  },
  f180: {
    source: require('@/assets/foods/f180.jpg'),
    credit: 'Daderot, CC0',
    page: 'https://commons.wikimedia.org/wiki/File:Corn_kernels_in_bowl_-_Massachusetts.jpg',
  },
  f181: {
    source: require('@/assets/foods/f181.jpg'),
    credit: 'Ivar Leidus, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Mung_beans_(Vigna_radiata).jpg',
  },
  f182: {
    source: require('@/assets/foods/f182.jpg'),
    credit: 'Sanjay Acharya, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Black_gram.jpg',
  },
  f183: {
    source: require('@/assets/foods/f183.jpg'),
    credit: 'Simon Law (sfllaw) from Montréal, QC, Canada, CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Chana_masala.jpg',
  },
  f184: {
    source: require('@/assets/foods/f184.jpg'),
    credit: 'Kaushlendrapathe, CC BY 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Sprouts_of_Black_Chickpeas_and_Green_Moong.jpg',
  },
  f185: {
    source: require('@/assets/foods/f185.jpg'),
    credit: 'Tammy Green (aka Zesmerelda) from Chicago Upscale Dining + Lounge Republic Pan-A, CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Edamame_by_Zesmerelda_in_Chicago.jpg',
  },
  f186: {
    source: require('@/assets/foods/f186.jpg'),
    credit: 'rawpixel, CC0',
    page: 'https://commons.wikimedia.org/wiki/File:Cooked_soybeans_on_plate.jpg',
  },
  f187: {
    source: require('@/assets/foods/f187.jpg'),
    credit: 'Veganbaking.net from USA, CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Tempeh_(8681605421).jpg',
  },
  f188: {
    source: require('@/assets/foods/f188.jpg'),
    credit: 'Beyrouthhh at English Wikipedia, CC BY 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Lebanese_style_hummus.jpg',
  },
  f189: {
    source: require('@/assets/foods/f189.jpg'),
    credit: 'KartikMistry, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Dal_Dhokali.jpg',
  },
  f190: {
    source: require('@/assets/foods/f190.jpg'),
    credit: 'Southofindia, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Tadka_Dal.jpg',
  },
  f191: {
    source: require('@/assets/foods/f191.jpg'),
    credit: 'Takeaway, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Scrambed_eggs.jpg',
  },
  f192: {
    source: require('@/assets/foods/f083.jpg'),
    credit: 'Renee Comet (photographer), Public domain',
    page: 'https://commons.wikimedia.org/wiki/File:FoodOmelete.jpg',
  },
  f193: {
    source: require('@/assets/foods/f193.jpg'),
    credit: 'Missvain, CC BY 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Fog_Eater_Cafe_-_April_2023_-_Sarah_Stierch_04.jpg',
  },
  f194: {
    source: require('@/assets/foods/f194.jpg'),
    credit: 'HaJunkiyada, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Liat_Portal_for_Foodie_Disorder_-_Chicken_Liver_with_Chestnuts_and_Rice.jpg',
  },
  f195: {
    source: require('@/assets/foods/f195.jpg'),
    credit: 'Missvain, CC BY 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Cooked_turkey_breast_-_November_2023_-_Sarah_Stierch.jpg',
  },
  f196: {
    source: require('@/assets/foods/f196.jpg'),
    credit: 'Cyapoj, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Keema_and_Rice.jpg',
  },
  f197: {
    source: require('@/assets/foods/f197.jpg'),
    credit: 'daSupremo, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Grilled_Tilapia_and_pear_with_pepper.jpg',
  },
  f198: {
    source: require('@/assets/foods/f198.jpg'),
    credit: 'Yusuke Kawasaki from Tokyo, Japan, CC BY 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Grilled_Sardines_5.50%E2%82%AC_Marisqueira_O_Varino_Nazar%C3%A9_(3785526688).jpg',
  },
  f199: {
    source: require('@/assets/foods/f199.jpg'),
    credit: 'Pkd2512, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Catla_fish_in_mustard_curry_-_Kolkata_-_West_Bengal.jpg',
  },
  f200: {
    source: require('@/assets/foods/f200.jpg'),
    credit: 'রিজওয়ান আহমেদ, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:%E0%A6%90%E0%A6%A4%E0%A6%BF%E0%A6%B9%E0%A7%8D%E0%A6%AF%E0%A6%AC%E0%A6%BE%E0%A6%B9%E0%A7%80_%E0%A6%B8%E0%A6%B0%E0%A7%8D%E0%A6%B7%E0%A7%87_%E0%A6%87%E0%A6%B2%E0%A6%BF%E0%A6%B6.jpg',
  },
  f201: {
    source: require('@/assets/foods/f201.jpg'),
    credit: 'FASTILY (TALK), CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Cottagecheese200px.jpg',
  },
  f202: {
    source: require('@/assets/foods/f202.jpg'),
    credit: 'Quijote at Russian Wikipedia, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Kefir_in_a_glass.JPG',
  },
  f203: {
    source: require('@/assets/foods/f203.jpg'),
    credit: 'Amazing Almonds, CC BY 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Home-made_almond_milk,_November_2012.jpg',
  },
  f204: {
    source: require('@/assets/foods/f204.jpg'),
    credit: 'Kjokkenutstyr, CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:004-soymilk.jpg',
  },
  f205: {
    source: require('@/assets/foods/f205.jpg'),
    credit: 'Ravi Dwivedi, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Boondi_Raita.jpg',
  },
  f206: {
    source: require('@/assets/foods/f206.jpg'),
    credit: 'Sonia Goyal, CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Cucumber-raita.jpg',
  },
  f207: {
    source: require('@/assets/foods/f207.jpg'),
    credit: 'Andy Li, CC0',
    page: 'https://commons.wikimedia.org/wiki/File:Golden_turmeric_latte_-_Hello_My_Moon_2024-04-07.jpg',
  },
  f208: {
    source: require('@/assets/foods/f208.jpg'),
    credit: 'Meghana Mohanty, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Paneer_tikka.jpg',
  },
  f209: {
    source: require('@/assets/foods/f209.jpg'),
    credit: 'rawpixel.com, CC0',
    page: 'https://commons.wikimedia.org/wiki/File:Kiwi_Smoothie.jpg',
  },
  f210: {
    source: require('@/assets/foods/f206.jpg'),
    credit: 'Sonia Goyal, CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Cucumber-raita.jpg',
  },
  f211: {
    source: require('@/assets/foods/f211.jpg'),
    credit: 'AnsLibFan, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Aloo_Methi_Bhujia.jpg',
  },
  f212: {
    source: require('@/assets/foods/f212.jpg'),
    credit: 'Anamika mathur, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Laajawaab_Drumstick_Curry.jpg',
  },
  f213: {
    source: require('@/assets/foods/f213.jpg'),
    credit: 'Mdsmds0, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Pumpkin_Curry_(Kaddu_Ki_Sabzi).JPG',
  },
  f214: {
    source: require('@/assets/foods/f214.jpg'),
    credit: 'Salil Kumar Mukherjee, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Potol_(_pointed_gourd)_Korma.jpg',
  },
  f215: {
    source: require('@/assets/foods/f215.jpg'),
    credit: 'Unknown, GFDL 1.2',
    page: 'https://commons.wikimedia.org/wiki/File:Heaps_of_beans.jpg',
  },
  f216: {
    source: require('@/assets/foods/f216.jpg'),
    credit: 'HaJunkiyada, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Liat_Portal_for_Foodie_Disorder_-_Vegan_Majadra_with_zucchini_and_roasted_cauliflower.jpg',
  },
  f217: {
    source: require('@/assets/foods/f217.jpg'),
    credit: 'KimYunmi, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Different_kinds_of_White_Radish.png',
  },
  f218: {
    source: require('@/assets/foods/f218.jpg'),
    credit: 'thebittenword.com, CC BY 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Turnip_2622027.jpg',
  },
  f219: {
    source: require('@/assets/foods/f219.jpg'),
    credit: 'Mullookkaaran, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Jackfruit_Flesh.jpg',
  },
  f220: {
    source: require('@/assets/foods/f220.jpg'),
    credit: 'HaJunkiyada, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Liat_Portal_for_Foodie_Disorder_-_Avocado_Halves.jpg',
  },
  f221: {
    source: require('@/assets/foods/f221.jpg'),
    credit: 'Sivaanbrook, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Kiwi_fruit_pastel.jpg',
  },
  f222: {
    source: require('@/assets/foods/f222.jpg'),
    credit: 'Ivar Leidus, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Garden_strawberry_(Fragaria_%C3%97_ananassa)_single2.jpg',
  },
  f223: {
    source: require('@/assets/foods/f223.jpg'),
    credit: 'Petar Milošević, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Dish_of_blueberries.jpg',
  },
  f224: {
    source: require('@/assets/foods/f224.jpg'),
    credit: 'Adityamadhav83, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:(Citrus_limetta)_Mosambi_at_a_market_in_Seethammadhara.jpg',
  },
  f225: {
    source: require('@/assets/foods/f225.jpg'),
    credit: 'SarKaLay စာကလေး, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Gooseberries_Amla_Amalaki_ZeePhyuTee.jpg',
  },
  f226: {
    source: require('@/assets/foods/f226.jpg'),
    credit: 'Ivar Leidus, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Plums_African_Rose_-_whole,_halved_and_slice.jpg',
  },
  f227: {
    source: require('@/assets/foods/f227.jpg'),
    credit: 'Jack Dykinga, USDA, Public domain',
    page: 'https://commons.wikimedia.org/wiki/File:Autumn_Red_peaches.jpg',
  },
  f228: {
    source: require('@/assets/foods/f228.jpg'),
    credit: 'Ivar Leidus, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Lychee_fruits_and_seed.jpg',
  },
  f229: {
    source: require('@/assets/foods/f229.jpg'),
    credit: 'Khả Vân Đại Hãn, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Syzygium_cumini_(black_plum).jpg',
  },
  f230: {
    source: require('@/assets/foods/f230.jpg'),
    credit: 'Daderot, CC0',
    page: 'https://commons.wikimedia.org/wiki/File:Dried_figs_-_Massachusetts.jpg',
  },
  f231: {
    source: require('@/assets/foods/f231.jpg'),
    credit: 'Sanjay ach, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Sa_white_sesame_seeds.jpg',
  },
  f232: {
    source: require('@/assets/foods/f232.jpg'),
    credit: 'MPart4, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Hemp_seeds_protein.jpg',
  },
  f233: {
    source: require('@/assets/foods/f233.jpg'),
    credit: 'רנדום, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Bertholletia_excelsa_seeds_closeup.jpg',
  },
  f234: {
    source: require('@/assets/foods/f234.jpg'),
    credit: 'Ivar Leidus, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Hazelnuts_(Corylus_avellana)_-_whole_with_kernels_(cropped2).jpg',
  },
  f235: {
    source: require('@/assets/foods/f235.jpg'),
    credit: 'Breville USA, CC BY 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Breville_Boss-_Almond_Butter_(square_crop).jpg',
  },
  f236: {
    source: require('@/assets/foods/f236.jpg'),
    credit: 'Kanikatwl, CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Shikanji-_served_with_pomegranate,grated_apple_and_mint.jpg',
  },
  f237: {
    source: require('@/assets/foods/f237.jpg'),
    credit: 'Alessandro Martini, CC0',
    page: 'https://commons.wikimedia.org/wiki/File:Green_tea_3_appearances.jpg',
  },
  f238: {
    source: require('@/assets/foods/f238.jpg'),
    credit: 'Julius Schorzman, CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:A_small_cup_of_coffee.JPG',
  },
  f239: {
    source: require('@/assets/foods/f239.jpg'),
    credit: 'Jennifer, CC BY 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Vegetable_udon_noodle_soup.jpg',
  },
  f240: {
    source: require('@/assets/foods/f240.jpg'),
    credit: 'RWS, CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Bowl_of_chicken_soup.jpg',
  },
};
