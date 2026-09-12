<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreReportRequest extends FormRequest
{
    public function authorize(): bool { return $this->user() !== null; }

    public function rules(): array
    {
        return [
            'description' => ['required', 'string', 'max:10000'],
            'screenshot' => ['required', 'string', 'regex:/^data:image\/(png|jpeg);base64,/', 'max:8000000'],
            'route' => ['required', 'string', 'max:500'],
            'device_info' => ['nullable', 'string', 'max:1000'],
            'app_version' => ['nullable', 'string', 'max:100'],
        ];
    }
}
