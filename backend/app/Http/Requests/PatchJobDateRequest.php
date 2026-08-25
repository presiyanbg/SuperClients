<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class PatchJobDateRequest extends FormRequest
{
    public function authorize(): bool
    {
        $job = $this->route('job');
        return $this->user() && $job && $this->user()->id === optional($job->client)->user_id;
    }

    public function rules(): array
    {
        return [
            'date' => 'required|date_format:Y-m-d',
        ];
    }
}
