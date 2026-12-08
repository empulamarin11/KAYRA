import React from 'react';
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';

interface KayraLogoProps {
  size?: number;
}

/**
 * Official KAYRA vector logo:
 * - Curved Teal-Emerald gradient hands cradling a split heart
 * - 3 family silhouettes inside
 * - Mint ECG pulse line
 * - Dotted protective arc with warm amber (#F59E0B) circle
 */
export const KayraLogo: React.FC<KayraLogoProps> = ({ size = 72 }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" fill="none">
      <Defs>
        <LinearGradient id="kayraTealEmerald" x1="12" y1="20" x2="108" y2="104" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#0F766E" />
          <Stop offset="55%" stopColor="#14B8A6" />
          <Stop offset="100%" stopColor="#10B981" />
        </LinearGradient>
        <LinearGradient id="kayraHeartGrad" x1="34" y1="24" x2="88" y2="76" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#0F766E" />
          <Stop offset="100%" stopColor="#10B981" />
        </LinearGradient>
      </Defs>

      {/* Arco punteado protector + círculo ámbar #F59E0B */}
      <Path
        d="M22 44 C30 18, 86 14, 98 42"
        stroke="#0F766E"
        strokeWidth="2.6"
        strokeDasharray="4 4"
        strokeLinecap="round"
        opacity={0.75}
      />
      <Circle cx="98" cy="36" r="6" fill="#F59E0B" />
      <Circle cx="98" cy="36" r="9.5" stroke="#F59E0B" strokeWidth="1.5" opacity={0.35} />

      {/* Corazón dividido con 3 siluetas familiares */}
      <G>
        {/* Mitad izquierda */}
        <Path
          d="M59 38 C54 27, 36 27, 34 42 C32 54, 45 64, 58 74 L58 38 Z"
          fill="url(#kayraHeartGrad)"
          opacity={0.94}
        />
        {/* Mitad derecha */}
        <Path
          d="M61 38 C66 27, 84 27, 86 42 C88 54, 75 64, 62 74 L62 38 Z"
          fill="#10B981"
          opacity={0.86}
        />
        {/* 3 siluetas familiares estilizadas */}
        <Circle cx="49" cy="46" r="3.4" fill="#FFFFFF" />
        <Path d="M44 57 C44 52, 54 52, 54 57" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />

        <Circle cx="60" cy="43" r="3.6" fill="#F0FDFA" />
        <Path d="M55 56 C55 50, 65 50, 65 56" stroke="#F0FDFA" strokeWidth="2.5" strokeLinecap="round" />

        <Circle cx="71" cy="47" r="3.1" fill="#FFFFFF" />
        <Path d="M67 57 C67 53, 75 53, 75 57" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
      </G>

      {/* Línea ECG menta */}
      <Path
        d="M24 64 L41 64 L46 56 L52 70 L58 51 L64 68 L69 61 L74 64 L96 64"
        stroke="#A7F3D0"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Manos curvas acunando el corazón */}
      <Path
        d="M18 68 C20 92, 42 104, 58 104 C50 96, 36 86, 30 68 C27 61, 18 61, 18 68 Z"
        fill="url(#kayraTealEmerald)"
      />
      <Path
        d="M102 68 C100 92, 78 104, 62 104 C70 96, 84 86, 90 68 C93 61, 102 61, 102 68 Z"
        fill="url(#kayraTealEmerald)"
        opacity={0.92}
      />
    </Svg>
  );
};
