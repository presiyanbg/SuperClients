<?php

namespace App\Http\Requests;

use App\Models\Job;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class PatchJobScheduleRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->has('date') && ! $this->has('scheduled_date')) {
            $this->merge(['scheduled_date' => $this->input('date')]);
        }
    }

    public function authorize(): bool
    {
        return $this->user() && $this->route('job')?->client?->user_id === $this->user()->id;
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $job = $this->route('job');
            $hour = (float) $this->input('hour');
            $duration = max(0.5, (float) ($this->input('duration') ?? $job->duration ?? 0.5));
            $end = $hour + $duration;

            $overlaps = $job->newQuery()
                ->where('id', '!=', $job->getKey())
                ->whereDate('scheduled_date', $this->input('scheduled_date'))
                ->whereNotNull('hour')
                ->get(['hour', 'duration'])
                ->contains(function (Job $candidate) use ($hour, $end): bool {
                    $candidateHour = (float) $candidate->hour;
                    $candidateEnd = $candidateHour + max(0.5, (float) ($candidate->duration ?? 0.5));

                    return $candidateHour < $end && $candidateEnd > $hour;
                });

            if ($overlaps) {
                $validator->errors()->add('hour', 'The job schedule overlaps another job.');
            }
        });
    }

    public function rules(): array
    {
        return [
            'scheduled_date' => ['required', 'date_format:Y-m-d'],
            'hour' => ['required', 'numeric', 'min:0', 'max:23.5', 'multiple_of:0.5'],
            'duration' => ['sometimes', 'numeric', 'min:0.5', 'multiple_of:0.5'],
            'from_unassigned' => ['sometimes', 'boolean'],
        ];
    }
}
