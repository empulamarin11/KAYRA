import React, { useId } from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

const TRAZOS_ARCO = 'M480 184.5L491 175M520 154L548 140M581 127L611 120M646 116.5L677 118.5M712 126L740 137M811 206L822 234M828 270V301M824 336L820.5 351';

/**
 * Logotipo oficial de KAYRA, redibujado sobre el de la bienvenida de Figma: dos manos que forman
 * un corazón, tres personas, el latido y el arco punteado con su punto ámbar.
 * @param {{size?: number}} props size: ancho del dibujo; va centrado en un cuadrado.
 */
export const KayraLogo = ({ size = 72 }) => {
    // Un id por logo: en web, dos logos con el mismo id comparten el degradado y uno queda sin color.
    const id = useId().replace(/[^a-zA-Z0-9]/g, '');
    const [oscuro, corazon, hoja] = ['oscuro', 'corazon', 'hoja'].map((n) => `kayra-${n}-${id}`);
    return (
        <Svg width={size} height={size} viewBox="100.5 26.5 739 739" fill="none">
            <Defs>
                <LinearGradient id={oscuro} gradientUnits="userSpaceOnUse" x1="120" y1="240" x2="440" y2="680">
                    <Stop offset="0" stopColor="#07434B" />
                    <Stop offset="1" stopColor="#0F766E" />
                </LinearGradient>
                <LinearGradient id={corazon} gradientUnits="userSpaceOnUse" x1="520" y1="190" x2="745" y2="400">
                    <Stop offset="0" stopColor="#3DB76B" />
                    <Stop offset="1" stopColor="#12805F" />
                </LinearGradient>
                <LinearGradient id={hoja} gradientUnits="userSpaceOnUse" x1="560" y1="500" x2="720" y2="620">
                    <Stop offset="0" stopColor="#2FA866" />
                    <Stop offset="1" stopColor="#178560" />
                </LinearGradient>
            </Defs>

            <Path d="M466 255C430 195 370 158 310 158C225 158 159 225 159 313C159 370 190 410 238 429C215 405 204 380 204 350C204 270 270 205 350 205C400 205 440 225 466 255Z" fill={`url(#${oscuro})`} />
            <Path d="M466 255C500 195 560 158 620 158C705 158 772 225 772 313C772 365 742 405 694 429C716 405 727 380 727 350C727 270 662 205 582 205C530 205 492 225 466 255Z" fill={`url(#${corazon})`} />

            <Circle cx="376" cy="289" r="45" fill="#08555B" />
            <Circle cx="567" cy="294" r="42" fill="#08555B" />
            <Path d="M272 428C276 375 315 339 365 339C390 339 412 348 427 362C403 385 390 415 390 456C350 452 310 443 272 428Z" fill="#08555B" />
            <Path d="M511 362C527 347 550 339 572 339C620 339 658 375 663 428C625 443 590 452 547 456C545 415 533 385 511 362Z" fill="#08555B" />
            <Circle cx="468" cy="360" r="31.5" fill="#1A8F76" />
            <Path d="M418 461C420 425 440 402 470 402C500 402 520 425 522 461Z" fill="#1A8F76" />

            <Path d="M127 324C150 420 215 505 322 540C270 515 225 470 190 419C250 445 320 470 362 512C405 555 435 610 453 683C270 670 107 560 107 415C107 380 114 350 127 324Z" fill={`url(#${oscuro})`} />
            <Path d="M797 324C775 420 710 505 603 540C655 515 700 470 735 419C675 445 605 470 563 512C520 555 490 610 472 683C655 670 818 560 818 415C818 380 811 350 797 324Z" fill={`url(#${hoja})`} />

            <Path d="M306 503.5H406L420 475L436 543L465 425L483 561L501 481L513 503.5H630" stroke="#0F6E68" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
            <Path d={TRAZOS_ARCO} stroke="#15877B" strokeWidth="11" strokeLinecap="round" />
            <Circle cx="776" cy="157" r="33" fill="#F59E0B" />
        </Svg>
    );
};
