interface Props {
  mood?: 'cheer' | 'proud' | 'alert'
  size?: number
}

/**
 * 原创矢量萌宠「小金豆」— 致敬多邻国陪伴式正反馈交互
 */
export function WealthMascot({ mood = 'cheer', size = 56 }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      style={{ filter: 'drop-shadow(0 6px 12px rgba(88, 204, 2, 0.28))' }}
      aria-hidden
    >
      {/* 嫩芽小叶 */}
      <path d="M40 16C40 10 47 5 54 7C53 14 47 18 40 16Z" fill="#58CC02" />
      <path d="M40 17C38 11 31 8 26 11C28 16 34 19 40 17Z" fill="#89E219" />
      {/* 圆润饱满的翡翠元宝身体 */}
      <rect x="12" y="18" width="56" height="52" rx="26" fill="url(#jindouBody)" />
      <rect x="16" y="21" width="48" height="44" rx="22" fill="url(#jindouShine)" fillOpacity="0.45" />
      {/* 金色小肚皮 */}
      <ellipse cx="40" cy="54" rx="16" ry="11" fill="#FFF4CC" />
      <circle cx="40" cy="54" r="5.5" fill="#FFC800" />
      <rect x="38.4" y="52.4" width="3.2" height="3.2" rx="0.6" fill="#E59800" />

      {/* 大眼睛（多邻国神态精髓） */}
      <circle cx="29" cy="37" r="7.5" fill="#FFFFFF" />
      <circle cx="51" cy="37" r="7.5" fill="#FFFFFF" />
      {mood === 'proud' ? (
        <>
          <path d="M25.5 37.5C27 34.5 31 34.5 32.5 37.5" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M47.5 37.5C49 34.5 53 34.5 54.5 37.5" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="30.2" cy="37" r="4" fill="#1E293B" />
          <circle cx="52.2" cy="37" r="4" fill="#1E293B" />
          <circle cx="31.7" cy="35.2" r="1.4" fill="#FFFFFF" />
          <circle cx="53.7" cy="35.2" r="1.4" fill="#FFFFFF" />
        </>
      )}

      {/* 腮红 */}
      <ellipse cx="21" cy="43.5" rx="3.4" ry="2" fill="#FF86B4" fillOpacity="0.55" />
      <ellipse cx="59" cy="43.5" rx="3.4" ry="2" fill="#FF86B4" fillOpacity="0.55" />

      {/* 微笑嘴巴 */}
      {mood === 'alert' ? (
        <circle cx="40" cy="43.5" r="2.8" fill="#FF9600" />
      ) : (
        <path d="M35.5 42.5C37.5 45.8 42.5 45.8 44.5 42.5" stroke="#FF9600" strokeWidth="2.8" strokeLinecap="round" />
      )}

      <defs>
        <linearGradient id="jindouBody" x1="16" y1="18" x2="64" y2="70" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6EE319" />
          <stop offset="1" stopColor="#2FB800" />
        </linearGradient>
        <linearGradient id="jindouShine" x1="40" y1="20" x2="40" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  )
}
