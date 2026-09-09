<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class PatchJobDateRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->has('date') && ! $this->has('scheduled_date')) {
            $this->merge(['scheduled_date' => $this->input('date')]);
        }
    }

    public function authorize(): bool
    {
        $job = $this->route('job');
        return $this->user() && $job && $this->user()->id === optional($job->client)->user_id;
    }

    public function rules(): array
    {
        return [
            'scheduled_date' => 'required|date_format:Y-m-d',
        ];
    }
}
