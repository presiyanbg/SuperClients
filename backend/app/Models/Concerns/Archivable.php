<?php

namespace App\Models\Concerns;

use Illuminate\Database\Eloquent\Builder;

/**
 * Archive is intentionally separate from SoftDeletes: archived records are
 * reversible and hidden from normal application queries, while deleted_at
 * remains the destructive retention state.
 */
trait Archivable
{
    public static function bootArchivable(): void
    {
        static::addGlobalScope('notArchived', function (Builder $builder): void {
            $builder->whereNull($builder->getModel()->getTable().'.archived_at');
        });
    }
}
