const cityAliases = {
    'хуа хин': 'Hua Hin,TH',
    'хуахин': 'Hua Hin,TH',
    'хуа-хин': 'Hua Hin,TH',
    'hua hin': 'Hua Hin,TH',
    'huahin': 'Hua Hin,TH',
    'hua-hin': 'Hua Hin,TH',

    'москва': 'Moscow',
    'moscow': 'Moscow',

    'санкт-петербург': 'Saint Petersburg',
    'спб': 'Saint Petersburg',
    'питер': 'Saint Petersburg',
    'saint petersburg': 'Saint Petersburg',
    'st petersburg': 'Saint Petersburg',

    'екатеринбург': 'Yekaterinburg',
    'екб': 'Yekaterinburg',
    'yekaterinburg': 'Yekaterinburg',

    'новосибирск': 'Novosibirsk',
    'нск': 'Novosibirsk',
    'novosibirsk': 'Novosibirsk',

    'казань': 'Kazan',
    'kazan': 'Kazan',

    'нижний новгород': 'Nizhny Novgorod',
    'нижний': 'Nizhny Novgorod',
    'nizhny novgorod': 'Nizhny Novgorod',

    'челябинск': 'Chelyabinsk',
    'chelyabinsk': 'Chelyabinsk',

    'самара': 'Samara',
    'samara': 'Samara',

    'омск': 'Omsk',
    'omsk': 'Omsk',

    'ростов-на-дону': 'Rostov-on-Don',
    'ростов': 'Rostov-on-Don',
    'rostov-on-don': 'Rostov-on-Don',

    'уфа': 'Ufa',
    'ufa': 'Ufa',

    'красноярск': 'Krasnoyarsk',
    'krasnoyarsk': 'Krasnoyarsk',

    'воронеж': 'Voronezh',
    'voronezh': 'Voronezh',

    'пермь': 'Perm',
    'perm': 'Perm',

    'волгоград': 'Volgograd',
    'volgograd': 'Volgograd',

    'краснодар': 'Krasnodar',
    'krasnodar': 'Krasnodar',

    'саратов': 'Saratov',
    'saratov': 'Saratov',

    'тюмень': 'Tyumen',
    'tyumen': 'Tyumen',

    'тольятти': 'Tolyatti',
    'tolyatti': 'Tolyatti',

    'ижевск': 'Izhevsk',
    'izhevsk': 'Izhevsk',

    'барнаул': 'Barnaul',
    'barnaul': 'Barnaul',

    'ульяновск': 'Ulyanovsk',
    'ulyanovsk': 'Ulyanovsk',

    'иркутск': 'Irkutsk',
    'irkutsk': 'Irkutsk',

    'хабаровск': 'Khabarovsk',
    'khabarovsk': 'Khabarovsk',

    'ярославль': 'Yaroslavl',
    'yaroslavl': 'Yaroslavl',

    'владивосток': 'Vladivostok',
    'vladivostok': 'Vladivostok',

    'махачкала': 'Makhachkala',
    'makhachkala': 'Makhachkala',

    'томск': 'Tomsk',
    'tomsk': 'Tomsk',

    'оренбург': 'Orenburg',
    'orenburg': 'Orenburg',

    'кемерово': 'Kemerovo',
    'kemerovo': 'Kemerovo',

    'рязань': 'Ryazan',
    'ryazan': 'Ryazan',

    'астрахань': 'Astrakhan',
    'astrakhan': 'Astrakhan',

    'пенза': 'Penza',
    'penza': 'Penza',

    'липецк': 'Lipetsk',
    'lipetsk': 'Lipetsk',

    'тула': 'Tula',
    'tula': 'Tula',

    'киров': 'Kirov',
    'kirov': 'Kirov',

    'чебоксары': 'Cheboksary',
    'cheboksary': 'Cheboksary',

    'курск': 'Kursk',
    'kursk': 'Kursk',

    'калининград': 'Kaliningrad',
    'kaliningrad': 'Kaliningrad',

    'брянск': 'Bryansk',
    'bryansk': 'Bryansk',

    'иваново': 'Ivanovo',
    'ivanovo': 'Ivanovo',

    'магнитогорск': 'Magnitogorsk',
    'magnitogorsk': 'Magnitogorsk',

    'тверь': 'Tver',
    'tver': 'Tver',

    'ставрополь': 'Stavropol',
    'stavropol': 'Stavropol',

    'белгород': 'Belgorod',
    'belgorod': 'Belgorod',

    'архангельск': 'Arkhangelsk',
    'arkhangelsk': 'Arkhangelsk'
};

function normalizeCityName(cityInput) {
    const normalized = cityInput.toLowerCase().trim();
    return cityAliases[normalized] || cityInput;
}

module.exports = {
    cityAliases,
    normalizeCityName
};