import { useEffect, useState } from 'react';
import type { CatalogItem } from '../../types';
import { ProceduralCover } from '../illustrations/FlamencoArt';

export function CoverArtwork({
  item,
  compact = false,
  iconOnly = false,
  className = '',
}: {
  item: Pick<CatalogItem, 'title' | 'creator' | 'coverUrl' | 'coverStyle' | 'proceduralCover'>;
  compact?: boolean;
  iconOnly?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [item.coverUrl]);

  const showPoster = Boolean(item.coverUrl) && item.coverStyle !== 'botanical' && !failed;

  if (showPoster && item.coverUrl) {
    return (
      <img
        src={item.coverUrl}
        alt={`Okładka: ${item.title}`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  return (
    <ProceduralCover
      title={item.title}
      creator={item.creator}
      palette={item.proceduralCover.palette}
      motif={item.proceduralCover.motif}
      archStyle={item.proceduralCover.archStyle}
      compact={compact}
      iconOnly={iconOnly}
    />
  );
}
