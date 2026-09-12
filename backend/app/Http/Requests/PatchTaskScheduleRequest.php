<?php

namespace App\Http\Requests;

use App\Models\Task;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class PatchTaskScheduleRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->has('date') && ! $this->has('scheduled_date')) {
            $this->merge(['scheduled_date' => $this->input('date')]);
        }
    }

    public function authorize(): bool
    {
        return $this->user() && $this->route('task')?->client?->user_id === $this->user()->id;
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $task = $this->route('task');
            $hour = (float) $this->input('hour');
            $duration = max(0.5, (float) ($this->input('duration') ?? $task->duration ?? 0.5));
            $end = $hour + $duration;

            $overlaps = $task->newQuery()
                ->where('id', '!=', $task->getKey())
                ->whereDate('scheduled_date', $this->input('scheduled_date'))
                ->whereNotNull('hour')
                ->get(['hour', 'duration'])
                ->contains(function (Task $candidate) use ($hour, $end): bool {
                    $candidateHour = (float) $candidate->hour;
                    $candidateEnd = $candidateHour + max(0.5, (float) ($candidate->duration ?? 0.5));

                    return $candidateHour < $end && $candidateEnd > $hour;
                });

            if ($overlaps) {
                $validator->errors()->add('hour', 'The task schedule overlaps another task.');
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
