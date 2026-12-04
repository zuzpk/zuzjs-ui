"use client";
import { forwardRef, ReactNode, useEffect, useImperativeHandle, useMemo, useState } from "react";
import Box from "../Box";
import Button from "../Button";
import Icon from "../Icon";
import Text from "../Text";
import { TextProps } from "../Text/types";
import SVGIcons from "../svgicons";
import { TreeItemHandler, TreeItemProps, TreeNode } from "./types";

const safeGetStorage = (key: string): string | null => {
    if (typeof window === "undefined") return null;
    try {
        return window.localStorage.getItem(key);
    } catch {
        return null;
    }
};

const safeSetStorage = (key: string, value: string): void => {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.setItem(key, value);
    } catch {
        // Ignore storage errors (private mode, quota exceeded, SSR)
    }
};

const TreeItem = forwardRef<TreeItemHandler, TreeItemProps>((props, ref) => {

    const { as, meta, nodes, icons, onSelect, treeTag, selected, roots, expanded, visited, ...rest } = props;
    const { tag, label, icon } = meta;
    
    const isRoot = useMemo(() => roots.includes(tag), [roots, tag]);
    const [isOpen, setIsOpen] = useState(expanded || isRoot);

    useImperativeHandle(ref, () => ({
        onSelect: (v: TreeNode) => onSelect(v.tag),
    }), [onSelect]);

    // Only persist to localStorage when an explicit treeTag is provided (avoids cross-tree key collisions)
    const storageKey = treeTag ? `--tn${treeTag}-${tag}` : null;
    
    const toggle = () => {
        const nextOpen = !isOpen;
        if (storageKey) {
            safeSetStorage(storageKey, nextOpen ? `1` : `0`);
        }
        setIsOpen(nextOpen);
    };

    useEffect(() => {
        if (!storageKey) {
            if (expanded || isRoot) {
                setIsOpen(true);
            }
            return;
        }
        const stored = safeGetStorage(storageKey);
        if (expanded || (isRoot && stored === null)) {
            safeSetStorage(storageKey, `1`);
            setIsOpen(true);
        } else {
            setIsOpen(stored === `1`);
        }
    }, [expanded, isRoot, storageKey]);

    const nextVisited = useMemo(() => {
        const next = new Set(visited);
        next.add(tag);
        return next;
    }, [visited, tag]);

    const _nodes = useMemo(
        () => nodes.filter(x => x.under === tag && !nextVisited.has(x.tag)),
        [nodes, tag, nextVisited]
    );

    const renderNodeIcon = (value: ReactNode, className: string) => {
        if (!value) return null;
        if (typeof value === "string") {
            return <Icon skeleton={rest.skeleton} className={className} name={value} />;
        }
        return <span className={className}>{value}</span>;
    };

    const resolvedArrowIcon = icons?.arrowClose && icons?.arrowOpen
        ? (_nodes.length === 0 ? icons.arrowDisabled || icons.arrowClose : isOpen ? icons.arrowOpen : icons.arrowClose)
        : null;

    const resolvedNodeIcon = icon || (
        isOpen
            ? (isRoot ? icons?.rootOpen || icons?.nodeOpen : icons?.nodeOpen)
            : (isRoot ? icons?.rootClose || icons?.nodeClose : icons?.nodeClose)
    );

    const hasChildren = _nodes.length > 0;

    return <Box
        role="treeitem"
        aria-expanded={hasChildren ? isOpen : undefined}
        aria-selected={selected === tag}
        className={`--treenode ${isRoot ? `--is-root` : ``} --treenode-${tag} flex cols`.trim()}>

        <Box 
            className={`--node --node-${tag} flex aic ${selected === tag ? `--selected` : ``}`.trim()}>
            <Button
                type="button"
                aria-label={isOpen ? `Collapse ${label}` : `Expand ${label}`}
                skeleton={rest.skeleton}
                onClick={toggle}
                className={`--node-aro-btn`}
                disabled={!hasChildren}>
                { resolvedArrowIcon
                    ? renderNodeIcon(resolvedArrowIcon, `--node-aro-icon`)
                    : !hasChildren ? SVGIcons.chevronBottom : isOpen ? SVGIcons.chevronBottom : SVGIcons.chevronRight }
            </Button>
            <Button 
                type="button"
                className={`--node-meta flex aic`}
                onClick={() => onSelect(tag)}>
                { resolvedNodeIcon && renderNodeIcon(resolvedNodeIcon, `--node-icon ${isRoot ? `--icon-root` : ``}`.trim()) }
                <Text {...{ className: `--node-label ${isRoot ? `--node-label-root` : ``}`.trim() } as TextProps} skeleton={rest.skeleton}>{label}</Text>
            </Button>
        </Box>

        {isOpen && hasChildren && <Box 
            role="group"
            className={`--sub-node tree-sub-node-${tag} flex cols`}>
            {_nodes.map(node => <TreeItem
                key={`--node-${node.tag}`}
                treeTag={treeTag}
                selected={selected} 
                onSelect={onSelect}
                icons={icons}
                roots={roots}
                expanded={node.expanded || false}
                skeleton={rest.skeleton}
                visited={nextVisited}
                meta={node}
                nodes={nodes}
                />)}</Box>}

    </Box>;

});

TreeItem.displayName = `TreeItem`;

export default TreeItem;