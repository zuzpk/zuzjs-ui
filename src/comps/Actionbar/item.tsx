"use client";
import { ActionBarItem } from './types';
import Button from '../Button';
import Icon from '../Icon';

const ActionItem = ({ label, icon, onClick, idx, selected, onHover } : ActionBarItem & { idx: number, selected?: boolean, onHover?: (idx: number) => void }) => {
    return <Button
        type="button"
        aria-label={label}
        onClick={onClick}
        onMouseMove={() => onHover?.(idx)}
        className={`--action ${selected ? `--selected` : ``} aic jcc rel`.trim()}>
        {typeof icon == `string` ? <Icon name={icon} /> : icon}
    </Button>
}

export default ActionItem;