import { View, Text, Input, ScrollView } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { reverseGeocode } from '../../un/api'
import './op13.scss'

const hotCities = ['北京', '上海', '三亚', '广州', '香港', '深圳', '南京', '成都', '杭州', '重庆', '西安', '苏州']

const cityGroups = {
  A: ['澳门', '阿坝', '阿克苏', '阿拉善', '阿勒泰', '阿里'],
  B: ['北京', '保定', '包头', '北海', '蚌埠', '宝鸡'],
  C: ['成都', '重庆', '长沙', '长春', '常州', '沧州'],
  D: ['东莞', '大连', '大同', '大庆', '德州', '东营'],
  E: ['鄂尔多斯', '恩施'],
  F: ['福州', '佛山', '抚顺', '阜阳', '抚州'],
  G: ['广州', '贵阳', '桂林', '赣州', '广元'],
  H: ['杭州', '哈尔滨', '海口', '合肥', '呼和浩特', '惠州', '湖州', '衡阳'],
  J: ['济南', '嘉兴', '金华', '九江', '吉林', '济宁', '荆州', '江门'],
  K: ['昆明', '开封', '喀什', '克拉玛依'],
  L: ['兰州', '洛阳', '连云港', '临沂', '柳州', '泸州', '乐山'],
  M: ['绵阳', '牡丹江', '茂名', '梅州'],
  N: ['南京', '南昌', '南宁', '宁波', '南通', '南阳'],
  P: ['平顶山', '濮阳', '莆田'],
  Q: ['青岛', '泉州', '秦皇岛', '齐齐哈尔', '清远'],
  R: ['日照', '日喀则'],
  S: ['上海', '深圳', '苏州', '沈阳', '石家庄', '三亚', '绍兴', '汕头'],
  T: ['天津', '太原', '唐山', '台州', '泰安'],
  W: ['武汉', '无锡', '温州', '乌鲁木齐', '潍坊', '威海', '芜湖'],
  X: ['西安', '厦门', '徐州', '襄阳', '咸阳', '湘潭'],
  Y: ['烟台', '扬州', '银川', '宜昌', '盐城', '义乌', '岳阳', '榆林'],
  Z: ['郑州', '珠海', '中山', '淄博', '株洲', '镇江', '湛江', '漳州']
}

const alphabet = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'J', 'K', 'L', 'M', 'N', 'P', 'Q', 'R', 'S', 'T', 'W', 'X', 'Y', 'Z']

export default function CitySelect() {
  const [searchText, setSearchText] = useState('')
  const [history, setHistory] = useState([])
  const [currentCity, setCurrentCity] = useState('')
  const [locating, setLocating] = useState(false)

  const getLocation = async () => {
    if (locating) return
    setLocating(true)
    
    try {
      const isH5 = process.env.TARO_ENV === 'h5'
      const res = await Taro.getLocation({
        type: isH5 ? 'wgs84' : 'gcj02'
      })
      
      const location = await reverseGeocode(res.latitude, res.longitude)
      
      if (location.city) {
        setCurrentCity(location.city)
      } else {
        Taro.showToast({ title: '无法获取城市', icon: 'none' })
      }
    } catch (err) {
      console.error('定位失败', err)
      Taro.showToast({ title: '定位失败', icon: 'none' })
    } finally {
      setLocating(false)
    }
  }

  useDidShow(() => {
    const savedHistory = Taro.getStorageSync('cityHistory') || []
    setHistory(savedHistory)
    getLocation()
  })

  // 选择城市
  const selectCity = (city) => {
    const newHistory = [city, ...history.filter(item => item !== city)].slice(0, 10)
    setHistory(newHistory)
    Taro.setStorageSync('cityHistory', newHistory)
    Taro.eventCenter.trigger('citySelected', city)
    Taro.navigateBack()
  }

  // 处理搜索
  const handleSearch = () => {
    if (!searchText.trim()) return
    selectCity(searchText)
  }

  // 清空历史
  const clearHistory = () => {
    setHistory([])
  }

  // 滚动到指定字母
  const scrollToLetter = (letter) => {
    Taro.pageScrollTo({
      selector: `#group-${letter}`,
      duration: 300
    })
  }

  return (
    <View className='city-select'>
      {/* 顶部搜索栏 */}
      <View className='search-header'>
        <View className='search-box'>
          <Text className='search-icon'>🔍</Text>
          <Input
            className='search-input'
            placeholder='全球城市/区域/位置/酒店'
            value={searchText}
            onInput={e => setSearchText(e.detail.value)}
            onConfirm={handleSearch}
          />
        </View>
        <Text className='cancel-btn' onClick={() => Taro.navigateBack()}>取消</Text>
      </View>

      {/* 定位提示 - 显示当前城市 */}
      <View className='location-tip' onClick={getLocation}>
        <Text className='icon'>📍</Text>
        <Text className='text'>
          {currentCity ? `当前定位：${currentCity}` : '点击重新定位'}
        </Text>
      </View>

      <ScrollView scrollY className='scroll-view' scrollWithAnimation>
        {/* 历史搜索 */}
        {history.length > 0 && (
          <View className='section'>
            <View className='section-header'>
              <Text className='title'>历史搜索</Text>
              <Text className='clear' onClick={clearHistory}>🗑️</Text>
            </View>
            <View className='history-tags'>
              {history.map((item, index) => (
                <Text key={index} className='tag' onClick={() => selectCity(item)}>{item}</Text>
              ))}
            </View>
          </View>
        )}

        {/* 热门城市 */}
        <View className='section'>
          <View className='section-header'>
            <Text className='title'>国内热门城市</Text>
          </View>
          <View className='hot-grid'>
            {hotCities.map(city => (
              <Text key={city} className='hot-item' onClick={() => selectCity(city)}>{city}</Text>
            ))}
          </View>
        </View>

        {/* 字母分组城市 */}
        {alphabet.map(letter => (
          cityGroups[letter] && cityGroups[letter].length > 0 && (
            <View key={letter} id={`group-${letter}`} className='city-group'>
              <Text className='group-letter'>{letter}</Text>
              {cityGroups[letter].map(city => (
                <Text key={city} className='city-item' onClick={() => selectCity(city)}>{city}</Text>
              ))}
            </View>
          )
        ))}
      </ScrollView>

      {/* 右侧字母索引 */}
      <View className='alphabet-index'>
        {alphabet.map(letter => (
          <Text key={letter} className='letter' onClick={() => scrollToLetter(letter)}>{letter}</Text>
        ))}
      </View>
    </View>
  )
}