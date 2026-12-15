import React, { useEffect, useState } from 'react';
import { HexColorPicker } from 'react-colorful';
import Button from '../ui/Button';
import Icon from '../ui/Icon';
import Label from '../ui/Label';
import Input from '../ui/Input';
import ColorButton from './ColorButton';
import { MORE_COLORS, COLORS } from '../../constants/color';
import { PopoverClose } from '@radix-ui/react-popover';

interface ColorPickerProps {
  color: string;
  onChange?: (value: string) => void;
  onReset?: () => void;
}

function rgbToHex(value: string): string | null {
  const match = value.match(
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i
  );
  if (!match) return null;
  const hex = [match[1], match[2], match[3]]
    .map((n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0'))
    .join('');
  return `#${hex.toUpperCase()}`;
}

function normalizeHexColor(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'DEFAULT') return null;

  const fromRgb = rgbToHex(trimmed);
  if (fromRgb) return fromRgb;

  const cleaned = trimmed.startsWith('#') ? trimmed.slice(1) : trimmed;
  if (/^[0-9a-f]{3}$/i.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('');
    return `#${expanded.toUpperCase()}`;
  }
  if (/^[0-9a-f]{6}$/i.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return null;
}

const ColorPicker = (props: ColorPickerProps) => {
  const [activeTab, setActiveTab] = useState<'swatches' | 'custom'>('swatches');
  const [color, setColor] = useState(
    () => normalizeHexColor(props.color) ?? '#000000'
  );

  useEffect(() => {
    const normalized = normalizeHexColor(props.color);
    if (normalized) {
      setColor(normalized);
    }
  }, [props.color]);

  const isColorEqual = (a: string, b: string): boolean => {
    const na = normalizeHexColor(a);
    const nb = normalizeHexColor(b);
    return Boolean(na && nb && na === nb);
  };

  const handleSwatchSelect = (nextColor: string) => {
    const normalized = normalizeHexColor(nextColor);
    if (!normalized) return;
    setColor(normalized);
    props.onChange?.(normalized);
  };

  const handleApply = () => {
    const normalized = normalizeHexColor(color);
    if (normalized) {
      props.onChange?.(normalized);
    }
  };

  const renderColorList = (colors: string[], label: string) => (
    <div>
      <Label as='span'>{label}</Label>
      <div className='rte-color__list'>
        {colors.map((item) => (
          <PopoverClose key={item} asChild>
            <span>
              <ColorButton
                active={isColorEqual(item, props.color)}
                color={item}
                onClick={() => handleSwatchSelect(item)}
              />
            </span>
          </PopoverClose>
        ))}
      </div>
    </div>
  );

  return (
    <div className='rte-cp'>
      <div className='rte-cp__tabs'>
        {(
          [
            { id: 'swatches', label: 'Paleta' },
            { id: 'custom', label: 'Personalizado' }
          ] as const
        ).map((tab) => (
          <Button
            key={tab.id}
            variant='ghost'
            data-active={activeTab === tab.id || undefined}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setActiveTab(tab.id)}
            className='rte-cp__tab'
          >
            {tab.label}
          </Button>
        ))}
      </div>

      <div className='rte-cp__main'>
        {activeTab === 'swatches' && (
          <div className='rte-cp-swatches'>
            {renderColorList(COLORS, 'Colores principales')}
            {renderColorList(MORE_COLORS, 'Más colores')}
          </div>
        )}

        {activeTab === 'custom' && (
          <div className='rte-cp-custom'>
            <HexColorPicker
              className='rte-cp-custom__picker'
              style={{ width: '100%' }}
              color={normalizeHexColor(color) ?? '#000000'}
              onChange={(next) => setColor(next.toUpperCase())}
            />
            <div className='rte-cp-custom__preview'>
              <ColorButton
                color={normalizeHexColor(color) ?? '#000000'}
                tooltip={false}
              />
              <Input
                value={color}
                style={{ textTransform: 'uppercase' }}
                onChange={(e) => setColor(e.target.value)}
              />
            </div>
          </div>
        )}
      </div>

      <div className='rte-cp__actions'>
        <PopoverClose asChild>
          <Button
            variant='secondary'
            iconOnly
            title='Restablecer color'
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => props.onReset?.()}
          >
            <Icon name='PaletteOff' />
          </Button>
        </PopoverClose>
        <PopoverClose asChild>
          <Button
            style={{ width: '100%' }}
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleApply}
          >
            Aplicar
          </Button>
        </PopoverClose>
      </div>
    </div>
  );
};

export default ColorPicker;
